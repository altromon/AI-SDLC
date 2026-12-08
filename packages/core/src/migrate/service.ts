/**
 * MigrationOrchestrator and MigrationService: Core Execution and Coordination
 * Cites: CMP-053-MIGRATE-ENGINE, FR-053-CLI-MIGRATE-001, AGENTS.md
 */

import * as fs from 'fs';
import * as path from 'path';
import * as child_process from 'child_process';
import type {
  IMigrationService,
  MigrationOptions,
  MigrationResult,
  MigrationItemReport,
  MigrationSummary,
  MigrationFileStatus,
} from '../types/migrate.js';
import { FileSystemJailAdapter } from './fs-jail.js';
import { DiffDetector } from './diff-detector.js';
import { OverrideAnalyzer } from './override-analyzer.js';
import { PolicyRatchetEnforcer } from './policy-ratchet.js';
import { TimestampedBackupManagerAdapter } from './backup-manager.js';
import { TransactionManager } from './transaction-manager.js';
import {
  executePdacV5SpecPlan,
  planPdacV5SpecMigration,
  type PdacV5MigrationResult,
  type SpecMigrationPlanItem,
} from './pdac-v5-artifact-migrator.js';
import {
  STARTER_QUALITY_POLICY,
  STARTER_LICENSE_POLICY,
  STARTER_PRIVACY_POLICY,
  collectAgentFiles,
  detectProjectStacks,
  getCodingRulesFilesForStacks,
  resolveAgentTargets,
} from '../init/index.js';
import { STARTER_SCHEMAS } from '../init/starter-schemas.js';
import { STARTER_BASE_TEMPLATES } from '../init/starter-templates.js';
import { getAisdlcVersion, readAisdlcManifest, writeAisdlcManifest } from '../version.js';

export class MigrationOrchestrator {
  public fsJail = new FileSystemJailAdapter();
  public diffDetector = new DiffDetector();
  public analyzer = new OverrideAnalyzer();
  public ratchetEnforcer = new PolicyRatchetEnforcer();
  public backupManager = new TimestampedBackupManagerAdapter();
  public transactionManager = new TransactionManager();
}

interface GovernedItem {
  relPath: string;
  category: 'schema' | 'template' | 'policy' | 'agent';
  currentContent: string;
  targetContent: string;
  baseContent: string;
}

interface ItemEvaluation {
  summary: MigrationSummary;
  details: MigrationItemReport[];
  filesToModify: { relPath: string; content: string }[];
  filesToBackup: string[];
}

interface ItemClassification {
  status: MigrationFileStatus;
  message?: string;
  shouldModify: boolean;
  category: 'upToDate' | 'cleanUpdated' | 'overridesPreserved' | 'conflicts';
}

export function handleOverrideStatus(force?: boolean): ItemClassification {
  return force
    ? { status: 'CLEAN_UPDATE', message: 'Overridden file updated due to --force flag', shouldModify: true, category: 'cleanUpdated' }
    : { status: 'LOCAL_OVERRIDE_PRESERVED', message: 'Local customization retained (use --force to overwrite)', shouldModify: false, category: 'overridesPreserved' };
}

export function classifySingleItem(item: GovernedItem, orchestrator: MigrationOrchestrator, force?: boolean): ItemClassification {
  const rawStatus = orchestrator.analyzer.classify({
    currentContent: item.currentContent,
    targetContent: item.targetContent,
    baseContent: item.baseContent,
  });

  switch (rawStatus) {
    case 'UP_TO_DATE':
      return { status: 'UP_TO_DATE', shouldModify: false, category: 'upToDate' };
    case 'CLEAN_UPDATE':
      return { status: 'CLEAN_UPDATE', shouldModify: true, category: 'cleanUpdated' };
    case 'LOCAL_OVERRIDE_PRESERVED':
      return handleOverrideStatus(force);
    default:
      return { status: 'CONFLICT', message: 'Structural conflict or syntax corruption detected', shouldModify: false, category: 'conflicts' };
  }
}

export function evaluateGovernedTargets(targets: GovernedItem[], orchestrator: MigrationOrchestrator, force?: boolean): ItemEvaluation {
  const summary: MigrationSummary = { upToDate: 0, cleanUpdated: 0, overridesPreserved: 0, conflicts: 0 };
  const details: MigrationItemReport[] = [];
  const filesToModify: { relPath: string; content: string }[] = [];
  const filesToBackup: string[] = [];

  for (const item of targets) {
    const outcome = classifySingleItem(item, orchestrator, force);
    summary[outcome.category]++;

    details.push({
      file: item.relPath,
      category: item.category,
      status: outcome.status,
      currentDigest: item.currentContent ? orchestrator.diffDetector.computeDigest(item.currentContent) : undefined,
      targetDigest: item.targetContent ? orchestrator.diffDetector.computeDigest(item.targetContent) : undefined,
      message: outcome.message,
    });

    if (outcome.shouldModify) {
      filesToModify.push({ relPath: item.relPath, content: item.targetContent });
      filesToBackup.push(item.relPath);
    }
  }

  return { summary, details, filesToModify, filesToBackup };
}

export function buildCanonicalMap(): Map<string, { category: 'schema' | 'template' | 'policy' | 'agent'; content: string }> {
  const canonicalMap = new Map<string, { category: 'schema' | 'template' | 'policy' | 'agent'; content: string }>();
  canonicalMap.set('quality-policy.yaml', { category: 'policy', content: STARTER_QUALITY_POLICY });
  canonicalMap.set('license-policy.yaml', { category: 'policy', content: STARTER_LICENSE_POLICY });
  canonicalMap.set('privacy-policy.yaml', { category: 'policy', content: STARTER_PRIVACY_POLICY });

  for (const s of STARTER_SCHEMAS) {
    canonicalMap.set(s.relPath.replace(/\\/g, '/'), { category: 'schema', content: s.content });
  }
  for (const t of STARTER_BASE_TEMPLATES) {
    canonicalMap.set(t.relPath.replace(/\\/g, '/'), { category: 'template', content: t.content });
  }
  for (const a of collectAgentFiles(resolveAgentTargets('all')).files) {
    canonicalMap.set(a.relPath.replace(/\\/g, '/'), { category: 'agent', content: a.content });
  }
  return canonicalMap;
}

export function scanSchemasDir(schemasDir: string, canonicalMap: Map<string, { category: 'schema' | 'template' | 'policy' | 'agent'; content: string }>): GovernedItem[] {
  const items: GovernedItem[] = [];
  if (!fs.existsSync(schemasDir)) return items;
  try {
    for (const f of fs.readdirSync(schemasDir)) {
      if (f.endsWith('.json')) {
        const relPath = path.join('schemas', f).replace(/\\/g, '/');
        const content = fs.readFileSync(path.join(schemasDir, f), 'utf-8');
        const canonical = canonicalMap.get(relPath);
        const targetContent = canonical ? canonical.content : content;
        items.push({ relPath, category: 'schema', currentContent: content, targetContent, baseContent: targetContent });
      }
    }
  } catch {
    // ignore
  }
  return items;
}

export function resolveExitCode(summary: MigrationSummary): 0 | 1 | 2 {
  if (summary.conflicts > 0) return 2;
  if (summary.overridesPreserved > 0) return 1;
  return 0;
}

export function createProtectedBranchError(errorMsg?: string): MigrationResult {
  return {
    success: false,
    exitCode: 2,
    lifecycleState: 'MIGRATION-FAILED',
    summary: { upToDate: 0, cleanUpdated: 0, overridesPreserved: 0, conflicts: 0 },
    details: [{ file: 'workspace', category: 'policy', status: 'CONFLICT', message: errorMsg }],
  };
}

export function createTransactionFailureResult(summary: MigrationSummary, backupPath?: string, errorMsg?: string): MigrationResult {
  return {
    success: false,
    exitCode: 2,
    lifecycleState: 'MIGRATION-FAILED',
    summary,
    backupPath,
    details: [{ file: 'transaction', category: 'policy', status: 'CONFLICT', message: errorMsg || 'Transaction failed' }],
  };
}

export function discoverMissingCodingRules(root: string): GovernedItem[] {
  const stacks = detectProjectStacks(root);
  if (stacks.length === 0) return [];
  const items: GovernedItem[] = [];
  for (const ruleFile of getCodingRulesFilesForStacks(stacks, root)) {
    const relPath = ruleFile.relPath.replace(/\\/g, '/');
    if (!fs.existsSync(path.join(root, relPath))) {
      items.push({
        relPath,
        category: 'policy',
        currentContent: '',
        targetContent: ruleFile.content,
        baseContent: '',
      });
    }
  }
  return items;
}

export class MigrationService implements IMigrationService {
  constructor(private orchestrator: MigrationOrchestrator = new MigrationOrchestrator()) {}

  public async preview(options: MigrationOptions): Promise<MigrationResult> {
    return this.executeMigration({ ...options, dryRun: true });
  }

  public async migrate(options: MigrationOptions): Promise<MigrationResult> {
    return this.executeMigration({ ...options, dryRun: options.dryRun ?? false });
  }

  private isInsideGitRepository(repoRoot: string): boolean {
    try {
      const out = child_process.execSync('git rev-parse --is-inside-work-tree', {
        cwd: repoRoot,
        stdio: ['ignore', 'pipe', 'ignore'],
        encoding: 'utf-8',
      }).trim();
      return out === 'true';
    } catch {
      return false;
    }
  }

  private queryGitBranch(repoRoot: string): string | null {
    try {
      const out = child_process.execSync('git symbolic-ref --short HEAD', { cwd: repoRoot, stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf-8' }).trim();
      if (out) return out;
    } catch { /* fallback */ }

    try {
      const out = child_process.execSync('git rev-parse --abbrev-ref HEAD', { cwd: repoRoot, stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf-8' }).trim();
      if (out && out !== 'HEAD') return out;
    } catch { /* fallback */ }

    return null;
  }

  private async detectBranch(repoRoot: string): Promise<string | null> {
    if (!this.isInsideGitRepository(repoRoot)) {
      return 'non-git-workspace';
    }

    const localBranch = this.queryGitBranch(repoRoot);
    if (localBranch) return localBranch;

    return process.env.GITHUB_REF_NAME || process.env.CI_COMMIT_REF_NAME || null;
  }

  private isProtectedBranch(branch: string): boolean {
    return branch === 'main' || branch === 'master' || branch.startsWith('release/');
  }

  private async verifyBranchSafety(root: string, branchOption?: string): Promise<{ ok: boolean; branch?: string; error?: string }> {
    const branch = branchOption || (await this.detectBranch(root)) || undefined;
    if (!branch) {
      return { ok: false, error: 'ERR_PROTECTED_BRANCH_MIGRATION: Unable to determine Git branch in mutating migration' };
    }
    if (this.isProtectedBranch(branch)) {
      return { ok: false, branch, error: `ERR_PROTECTED_BRANCH_MIGRATION: Migration forbidden on protected branch "${branch}"` };
    }
    return { ok: true, branch };
  }

  public toRelativePosix(root: string, targetPath?: string): string | undefined {
    if (!targetPath) return undefined;
    const resolved = path.resolve(root, targetPath);
    return path.relative(root, resolved).replace(/\\/g, '/');
  }

  public redactHostPath(root: string, message: string): string {
    const escapedRoot = root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const posixRoot = root.replace(/\\/g, '/').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return message
      .replace(new RegExp(escapedRoot, 'g'), '.')
      .replace(new RegExp(posixRoot, 'g'), '.');
  }

  public async tryCreateBackup(root: string, files: string[]): Promise<{ ok: boolean; backupPath?: string; error?: string }> {
    try {
      const backupPath = await this.orchestrator.backupManager.createBackup(root, files);
      return { ok: true, backupPath };
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: this.redactHostPath(root, rawMsg) };
    }
  }

  public async commitOrRollback(
    root: string,
    evaluation: ItemEvaluation,
    backupPath: string | undefined,
    specPlan: SpecMigrationPlanItem[]
  ): Promise<{ success: boolean; backupPath?: string; v5Migration?: PdacV5MigrationResult; error?: string }> {
    await this.orchestrator.transactionManager.begin(root);
    try {
      for (const file of evaluation.filesToModify) {
        await this.orchestrator.transactionManager.stageFile(root, file.relPath, file.content);
      }
      await this.orchestrator.transactionManager.commit(root);
      const v5Migration = specPlan.length > 0 ? executePdacV5SpecPlan(root, specPlan, false) : undefined;
      return { success: true, backupPath: this.toRelativePosix(root, backupPath), v5Migration };
    } catch (err: unknown) {
      if (backupPath) this.orchestrator.transactionManager.rollbackSync(root, backupPath);
      const rawMsg = err instanceof Error ? err.message : String(err);
      return { success: false, backupPath: this.toRelativePosix(root, backupPath), error: this.redactHostPath(root, rawMsg) };
    }
  }

  private async runMutationTransaction(
    root: string,
    evaluation: ItemEvaluation,
    enableBackup: boolean,
    specPlan: SpecMigrationPlanItem[] = []
  ): Promise<{ success: boolean; backupPath?: string; v5Migration?: PdacV5MigrationResult; error?: string }> {
    let backupPath: string | undefined;
    if (enableBackup) {
      const allBackupFiles = Array.from(new Set([...evaluation.filesToBackup, ...specPlan.map((s) => s.fromRel)]));
      const bk = await this.tryCreateBackup(root, allBackupFiles);
      if (!bk.ok) return { success: false, error: bk.error };
      backupPath = bk.backupPath;
    }
    return this.commitOrRollback(root, evaluation, backupPath, specPlan);
  }

  public planSpecsSafely(root: string): { ok: true; plan: SpecMigrationPlanItem[] } | { ok: false; error: string } {
    try {
      return { ok: true, plan: planPdacV5SpecMigration(root) };
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      return { ok: false, error: this.redactHostPath(root, rawMsg) };
    }
  }

  public shouldSkipTransaction(isDryRun: boolean, evaluation: ItemEvaluation, specPlan: SpecMigrationPlanItem[]): boolean {
    return isDryRun || (evaluation.filesToModify.length === 0 && specPlan.length === 0);
  }

  private async executeMigration(options: MigrationOptions): Promise<MigrationResult> {
    const root = path.resolve(options.root || process.cwd());
    const isDryRun = Boolean(options.dryRun);
    if (!isDryRun) {
      const branchCheck = await this.verifyBranchSafety(root, options.branch);
      if (!branchCheck.ok) return createProtectedBranchError(branchCheck.error);
    }

    const evaluation = evaluateGovernedTargets(this.discoverGovernedFiles(root), this.orchestrator, options.force);
    const planned = this.planSpecsSafely(root);
    if (!planned.ok) return createTransactionFailureResult(evaluation.summary, undefined, planned.error);

    const specPlan = planned.plan;
    if (this.shouldSkipTransaction(isDryRun, evaluation, specPlan)) {
      const dryRunV5 = isDryRun && specPlan.length > 0 ? executePdacV5SpecPlan(root, specPlan, true) : undefined;
      return this.buildCompletedResult(root, evaluation, isDryRun, undefined, dryRunV5, specPlan);
    }

    const tx = await this.runMutationTransaction(root, evaluation, options.backup ?? true, specPlan);
    if (!tx.success) return createTransactionFailureResult(evaluation.summary, tx.backupPath, tx.error);
    return this.buildCompletedResult(root, evaluation, isDryRun, tx.backupPath, tx.v5Migration, specPlan);
  }

  public buildCompletedDetails(evaluation: ItemEvaluation, specPlan: SpecMigrationPlanItem[]): MigrationItemReport[] {
    return [
      ...evaluation.details.map((d) => ({ ...d, file: d.file.replace(/\\/g, '/') })),
      ...specPlan.map((s) => ({ file: s.toRel, category: 'spec' as const, status: 'CLEAN_UPDATE' as const })),
    ];
  }

  private buildCompletedResult(
    root: string,
    evaluation: ItemEvaluation,
    isDryRun: boolean,
    backupPath?: string,
    v5Migration?: PdacV5MigrationResult,
    specPlan: SpecMigrationPlanItem[] = []
  ): MigrationResult {
    const summary: MigrationSummary = {
      ...evaluation.summary,
      cleanUpdated: evaluation.summary.cleanUpdated + specPlan.length,
    };
    const exitCode = resolveExitCode(summary);
    if (!isDryRun && exitCode !== 2) this.syncManifestVersion(root);
    const lifecycleState = exitCode === 2 ? 'MIGRATION-FAILED' : isDryRun ? undefined : 'MIGRATED-V5';
    return {
      success: exitCode === 0,
      exitCode,
      ...(lifecycleState ? { lifecycleState } : {}),
      summary,
      backupPath: this.toRelativePosix(root, backupPath),
      ...(v5Migration ? { v5Migration: { ...v5Migration } } : {}),
      details: this.buildCompletedDetails(evaluation, specPlan),
    };
  }

  private syncManifestVersion(root: string): void {
    const installedVersion = getAisdlcVersion();
    const existing = readAisdlcManifest(root);
    if (!existing || existing.version !== installedVersion) {
      writeAisdlcManifest(root, installedVersion);
    }
  }


  private discoverGovernedFiles(root: string): GovernedItem[] {
    const items: GovernedItem[] = [];
    const canonicalMap = buildCanonicalMap();

    const policyFiles = ['quality-policy.yaml', 'license-policy.yaml', 'privacy-policy.yaml', 'dlp-policy.yaml'];
    for (const pf of policyFiles) {
      const fullPath = path.join(root, pf);
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, 'utf-8');
        const canonical = canonicalMap.get(pf);
        const targetContent = canonical ? canonical.content : content;
        items.push({ relPath: pf, category: 'policy', currentContent: content, targetContent, baseContent: targetContent });
      }
    }

    items.push(...scanSchemasDir(path.join(root, 'schemas'), canonicalMap));
    items.push(...discoverMissingCodingRules(root));
    items.push(...this.discoverAgentFiles(root));
    return items;
  }

  private discoverConfiguredAgentTargets(root: string): string[] {
    const targets: string[] = [];
    if (fs.existsSync(path.join(root, '.agent'))) targets.push('antigravity');
    if (fs.existsSync(path.join(root, '.cursor'))) targets.push('cursor');
    if (fs.existsSync(path.join(root, '.claude')) || fs.existsSync(path.join(root, 'CLAUDE.md'))) targets.push('claude');
    if (fs.existsSync(path.join(root, '.github', 'agents'))) targets.push('copilot');
    return targets;
  }

  private isGovernedAgentPath(relPath: string): boolean {
    const prefixes = ['.agent/', '.claude/', '.cursor/rules/', '.github/agents/'];
    return (
      prefixes.some((p) => relPath.startsWith(p)) ||
      relPath === 'CLAUDE.md' ||
      relPath.endsWith('/AGENTS.md') ||
      relPath === 'scripts/guard-post-edit.cjs'
    );
  }

  private discoverAgentFiles(root: string): GovernedItem[] {
    const configured = this.discoverConfiguredAgentTargets(root);
    if (configured.length === 0) return [];

    const items: GovernedItem[] = [];
    for (const f of collectAgentFiles(resolveAgentTargets(configured)).files) {
      const relPath = f.relPath.replace(/\\/g, '/');
      if (!this.isGovernedAgentPath(relPath)) continue;

      const fullPath = path.join(root, relPath);
      const exists = fs.existsSync(fullPath);
      const currentContent = exists ? fs.readFileSync(fullPath, 'utf-8') : '';
      items.push({ relPath, category: 'agent', currentContent, targetContent: f.content, baseContent: exists ? f.content : '' });
    }
    return items;
  }
}
