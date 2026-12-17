/**
 * AI-SDLC: Case-Safe Jailed PDaC v5 Artifact Migrator
 * Cites: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET, SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT,
 *        FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES, SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME, TSK-085-03
 */

import { execFileSync } from 'node:child_process';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import yaml from 'js-yaml';
import { parseSafeYamlFrontmatter } from '../pdac/yaml-frontmatter.js';
import { validateArtifactSchema } from '../verifiers/schemas.js';
import { FileSystemJailAdapter } from './fs-jail.js';

export interface CaseSafeRenameOptions {
  rootDir: string;
  fromRel: string;
  toRel: string;
}

export interface CaseSafeRenameResult {
  renamed: boolean;
  fromRel: string;
  toRel: string;
}

export interface SpecMigrationPlanItem {
  fromRel: string;
  toRel: string;
  needsRename: boolean;
  needsRewrite: boolean;
  newContent?: string;
  migratedFrontmatter?: Record<string, unknown>;
  strippedKeys: string[];
}

export interface PdacV5MigrationResult {
  migratedCount: number;
  renamedFiles: string[];
  normalizedArtifacts: string[];
  strippedLegacyKeys: string[];
}

const CLOSED_V1ALPHA2_PRODUCT_TYPES = new Set([
  'functional-requirement',
  'quality-requirement',
  'constraint',
  'use-case',
  'business-rule',
  'domain-term',
  'domain-lifecycle',
  'structured-behaviour',
  'actor',
  'journey',
  'bounded-context',
]);

const LEGACY_D2_KEYS = [
  'version',
  'schema-version',
  'category',
  'verifiable-by',
  'acceptance-format',
  'cucumber-tags',
  'enforce-bdd-variants',
  'gherkin',
  'supersedes',
  'superseded-by',
] as const;

const LEGACY_OPTIONAL_V1ALPHA2_REQUIRED_FIELDS = new Set([
  'derived-from',
  'verification',
  'applies-to',
  'quality-attribute',
  'purpose',
  'actors',
  'triggers',
  'steps',
  'intent',
  'rule',
  'definition',
  'states',
  'transitions',
  'initial-state',
]);

export function makeUniqueTmpRel(rootDir: string, baseRel: string): string {
  for (let i = 0; i < 8; i++) {
    const suffix = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const candidate = `${baseRel}.__case_tmp_${suffix}__`;
    if (!fs.existsSync(path.resolve(rootDir, candidate))) {
      return candidate;
    }
  }
  throw new Error(`ERR_TMP_COLLISION: Unable to allocate unique temporary filename for ${baseRel}`);
}

export function isGitTracked(rootDir: string, relPath: string): boolean {
  try {
    const out = execFileSync('git', ['ls-files', '--error-unmatch', '--', relPath], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.trim().length > 0;
  } catch {
    return false;
  }
}

export function formatExecError(err: unknown): string {
  const base = err instanceof Error ? err.message : String(err);
  const stderr = (err as { stderr?: Buffer | string })?.stderr;
  const stderrStr = stderr ? stderr.toString().trim() : '';
  return stderrStr && !base.includes(stderrStr) ? `${base} (${stderrStr})` : base;
}

const TRANSIENT_GIT_LOCK_RE = /index\.lock|Permission denied|EBUSY|EACCES/i;
const SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4));

export function execGitMvWithRetry(rootDir: string, fromRel: string, toRel: string, maxAttempts = 5): void {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      execFileSync('git', ['mv', '--', fromRel, toRel], { cwd: rootDir, stdio: ['ignore', 'ignore', 'pipe'] });
      return;
    } catch (err) {
      const msg = formatExecError(err);
      if (attempt < maxAttempts - 1 && TRANSIENT_GIT_LOCK_RE.test(msg)) {
        Atomics.wait(SLEEP_BUF, 0, 0, 50 * Math.pow(2, attempt));
        continue;
      }
      throw new Error(msg);
    }
  }
}

export function twoStepGitMv(rootDir: string, fromRel: string, toRel: string): void {
  const tmpRel = makeUniqueTmpRel(rootDir, fromRel);
  execGitMvWithRetry(rootDir, fromRel, tmpRel);
  try {
    execGitMvWithRetry(rootDir, tmpRel, toRel);
  } catch (err) {
    try {
      execGitMvWithRetry(rootDir, tmpRel, fromRel);
    } catch (rollbackErr) {
      process.stderr.write(`[aisdlc migrate] Failed to revert temporary git mv (${tmpRel} -> ${fromRel}): ${formatExecError(rollbackErr)}\n`);
    }
    throw err;
  }
}

export function twoStepFsRename(fromAbs: string, toAbs: string): void {
  const dir = path.dirname(fromAbs);
  const tmpAbs = path.join(dir, makeUniqueTmpRel(dir, path.basename(fromAbs)));
  fs.renameSync(fromAbs, tmpAbs);
  try {
    fs.renameSync(tmpAbs, toAbs);
  } catch (err) {
    try {
      fs.renameSync(tmpAbs, fromAbs);
    } catch (rollbackErr) {
      const msg = rollbackErr instanceof Error ? rollbackErr.message : String(rollbackErr);
      process.stderr.write(`[aisdlc migrate] Failed to revert temporary rename (${tmpAbs} -> ${fromAbs}): ${msg}\n`);
    }
    throw err;
  }
}

/**
 * Performs a two-step case-safe rename (git mv when tracked, fs.renameSync otherwise)
 * so Windows core.ignorecase=true indexes match lowercase <id.toLowerCase()>.md.
 */
export function renameSpecCaseSafe(opts: CaseSafeRenameOptions): CaseSafeRenameResult {
  const jail = new FileSystemJailAdapter(opts.rootDir);
  const fromAbs = jail.resolveSafeTarget(opts.fromRel);
  const toAbs = jail.resolveSafeTarget(opts.toRel);
  if (opts.fromRel === opts.toRel || !fs.existsSync(fromAbs)) {
    return { renamed: false, fromRel: opts.fromRel, toRel: opts.toRel };
  }

  fs.mkdirSync(path.dirname(toAbs), { recursive: true });
  if (isGitTracked(opts.rootDir, opts.fromRel)) {
    twoStepGitMv(opts.rootDir, opts.fromRel, opts.toRel);
  } else {
    twoStepFsRename(fromAbs, toAbs);
  }
  return { renamed: true, fromRel: opts.fromRel, toRel: opts.toRel };
}

const REQ_PREFIX_TYPE_MAP: ReadonlyArray<readonly [string, string]> = [
  ['QR-', 'quality-requirement'],
  ['CON-', 'constraint'],
  ['FR-', 'functional-requirement'],
];

const REQ_CATEGORY_TYPE_MAP: Record<string, string> = {
  quality: 'quality-requirement',
  'non-functional': 'quality-requirement',
  constraint: 'constraint',
};

export function resolveTargetV1Alpha2Type(data: Record<string, unknown>): string | undefined {
  if (data.type !== 'requirement') {
    return typeof data.type === 'string' ? data.type : undefined;
  }
  const id = typeof data.id === 'string' ? data.id : '';
  const byPrefix = REQ_PREFIX_TYPE_MAP.find(([prefix]) => id.startsWith(prefix));
  if (byPrefix) return byPrefix[1];
  const cat = typeof data.category === 'string' ? data.category.toLowerCase() : '';
  return REQ_CATEGORY_TYPE_MAP[cat] ?? 'functional-requirement';
}

export function normalizeDerivesFromKey(out: Record<string, unknown>): boolean {
  if (!Object.prototype.hasOwnProperty.call(out, 'derives-from')) return false;
  if (out['derived-from'] === undefined) out['derived-from'] = out['derives-from'];
  delete out['derives-from'];
  return true;
}

export function stripLegacyD2KeysFromRecord(out: Record<string, unknown>, targetType: string | undefined): string[] {
  if (!targetType || !CLOSED_V1ALPHA2_PRODUCT_TYPES.has(targetType)) return [];
  const strippedKeys: string[] = [];
  for (const key of LEGACY_D2_KEYS) {
    if (Object.prototype.hasOwnProperty.call(out, key)) {
      delete out[key];
      strippedKeys.push(key);
    }
  }
  return strippedKeys;
}

export function migrateArtifactFrontmatterWithMeta(
  data: Record<string, unknown>
): { frontmatter: Record<string, unknown>; strippedKeys: string[]; changed: boolean } {
  const out: Record<string, unknown> = { ...data };
  let changed = false;

  const targetType = resolveTargetV1Alpha2Type(out);
  if (targetType && targetType !== out.type) {
    out.type = targetType;
    changed = true;
  }
  if (normalizeDerivesFromKey(out)) changed = true;
  const strippedKeys = stripLegacyD2KeysFromRecord(out, targetType);
  if (strippedKeys.length > 0) changed = true;

  return { frontmatter: out, strippedKeys, changed };
}

/**
 * Type-aware migration to closed v1alpha2 frontmatter: strips legacy D2 keys on closed
 * v1alpha2 product artifact types while preserving required version on SEC-REQ-* / PRIV-REQ-*.
 */
export function migrateArtifactToV1Alpha2Frontmatter(data: Record<string, unknown>): Record<string, unknown> {
  return migrateArtifactFrontmatterWithMeta(data).frontmatter;
}

export function isBlockingSchemaError(errMsg: string): boolean {
  const missingMatch = errMsg.match(/missing required field '([^']+)'/i);
  if (missingMatch && LEGACY_OPTIONAL_V1ALPHA2_REQUIRED_FIELDS.has(missingMatch[1])) {
    return false;
  }
  return true;
}

export function validateMigratedFrontmatterInMemory(
  frontmatter: Record<string, unknown>,
  relPath: string,
  rootDir: string
): void {
  const type = typeof frontmatter.type === 'string' ? frontmatter.type : '';
  if (!type || !CLOSED_V1ALPHA2_PRODUCT_TYPES.has(type)) return;
  const validation = validateArtifactSchema(frontmatter, type, rootDir);
  if (validation.valid) return;
  const blocking = validation.errors.filter(isBlockingSchemaError);
  if (blocking.length > 0) {
    throw new Error(`ERR_MIGRATION_VALIDATION_FAILED: ${relPath}: ${blocking.join('; ')}`);
  }
}

export function visitUppercaseSpecEntry(
  e: fs.Dirent,
  dir: string,
  rootDir: string,
  jail: FileSystemJailAdapter,
  out: Array<{ fromRel: string; toRel: string }>
): void {
  if (e.isSymbolicLink()) {
    throw new Error(`ERR_SYMLINK_ESCAPE_DETECTED: Symbolic link forbidden in specs/: ${e.name}`);
  }
  const full = path.join(dir, e.name);
  const rel = path.relative(rootDir, full).replace(/\\/g, '/');
  jail.resolveSafeTarget(rel);
  if (e.isDirectory()) {
    collectUppercaseSpecFiles(full, rootDir, out);
  } else if (e.name.endsWith('.md') && e.name !== e.name.toLowerCase()) {
    const toRel = path.relative(rootDir, path.join(dir, e.name.toLowerCase())).replace(/\\/g, '/');
    out.push({ fromRel: rel, toRel });
  }
}

export function collectUppercaseSpecFiles(
  dir: string,
  rootDir: string,
  out: Array<{ fromRel: string; toRel: string }> = []
): Array<{ fromRel: string; toRel: string }> {
  if (!fs.existsSync(dir)) return out;
  const jail = new FileSystemJailAdapter(rootDir);
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    visitUppercaseSpecEntry(e, dir, rootDir, jail, out);
  }
  return out;
}

export function walkSpecMarkdownFiles(dir: string, rootDir: string, jail: FileSystemJailAdapter, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isSymbolicLink()) {
      throw new Error(`ERR_SYMLINK_ESCAPE_DETECTED: Symbolic link forbidden in specs/: ${e.name}`);
    }
    const full = path.join(dir, e.name);
    const rel = path.relative(rootDir, full).replace(/\\/g, '/');
    jail.resolveSafeTarget(rel);
    if (e.isDirectory()) {
      walkSpecMarkdownFiles(full, rootDir, jail, out);
    } else if (e.isFile() && e.name.endsWith('.md')) {
      out.push(rel);
    }
  }
  return out;
}

export function checkCaseFoldingCollisions(rootDir: string, items: SpecMigrationPlanItem[]): void {
  const seenTargets = new Map<string, string>();
  for (const item of items) {
    const key = item.toRel.toLowerCase();
    const existingSource = seenTargets.get(key);
    if (existingSource && existingSource !== item.fromRel) {
      throw new Error(`ERR_CASE_FOLDING_COLLISION: ${existingSource} and ${item.fromRel} both map to ${item.toRel}`);
    }
    seenTargets.set(key, item.fromRel);

    if (item.needsRename) {
      const dir = path.dirname(path.resolve(rootDir, item.fromRel));
      const fromBase = path.basename(item.fromRel);
      const toBase = path.basename(item.toRel);
      const entries = fs.readdirSync(dir);
      const conflictingTarget = entries.find((name) => name === toBase && name !== fromBase);
      if (conflictingTarget) {
        throw new Error(`ERR_CASE_FOLDING_COLLISION: Target ${item.toRel} already exists on disk`);
      }
    }
  }
}

export function buildSpecMigrationPlanItem(
  fromRel: string,
  jail: FileSystemJailAdapter
): SpecMigrationPlanItem | null {
  const absPath = jail.resolveSafeTarget(fromRel);
  const dirRel = path.posix.dirname(fromRel);
  const base = path.posix.basename(fromRel);
  const lowerBase = base.toLowerCase();
  const toRel = dirRel === '.' ? lowerBase : `${dirRel}/${lowerBase}`;
  const needsRename = base !== lowerBase;

  const parsed = parseSafeYamlFrontmatter(fs.readFileSync(absPath, 'utf-8'), fromRel);
  const rewritten = buildRewrittenSpecContent(parsed);
  if (!needsRename && !rewritten.needsRewrite) return null;

  return {
    fromRel,
    toRel,
    needsRename,
    needsRewrite: rewritten.needsRewrite,
    newContent: rewritten.newContent,
    migratedFrontmatter: rewritten.migratedFrontmatter,
    strippedKeys: rewritten.strippedKeys,
  };
}

export function buildRewrittenSpecContent(
  parsed: ReturnType<typeof parseSafeYamlFrontmatter>,
): { needsRewrite: boolean; newContent?: string; migratedFrontmatter?: Record<string, unknown>; strippedKeys: string[] } {
  if (!parsed.ok || !parsed.data) return { needsRewrite: false, strippedKeys: [] };
  const meta = migrateArtifactFrontmatterWithMeta(parsed.data);
  if (!meta.changed) return { needsRewrite: false, strippedKeys: [] };
  const dumped = yaml.dump(meta.frontmatter, { schema: yaml.JSON_SCHEMA, indent: 2, lineWidth: -1, noRefs: true }).trimEnd();
  return {
    needsRewrite: true,
    newContent: `---\n${dumped}\n---\n${parsed.body ?? ''}`,
    migratedFrontmatter: meta.frontmatter,
    strippedKeys: meta.strippedKeys,
  };
}

export function planPdacV5SpecMigration(rootDir: string): SpecMigrationPlanItem[] {
  const resolvedRoot = path.resolve(rootDir);
  const jail = new FileSystemJailAdapter(resolvedRoot);
  const specFiles = ['product', 'security', 'privacy'].flatMap((sub) =>
    walkSpecMarkdownFiles(path.join(resolvedRoot, 'specs', sub), resolvedRoot, jail)
  );
  const plan = specFiles
    .map((fromRel) => buildSpecMigrationPlanItem(fromRel, jail))
    .filter((item): item is SpecMigrationPlanItem => item !== null);
  checkCaseFoldingCollisions(resolvedRoot, plan);
  return plan;
}

export function applySpecPlanItem(
  resolvedRoot: string,
  jail: FileSystemJailAdapter,
  item: SpecMigrationPlanItem,
  completedRenames: Array<{ fromRel: string; toRel: string }>
): void {
  if (item.needsRename) {
    const res = renameSpecCaseSafe({ rootDir: resolvedRoot, fromRel: item.fromRel, toRel: item.toRel });
    if (res.renamed) completedRenames.push({ fromRel: item.fromRel, toRel: item.toRel });
  }
  if (item.needsRewrite && item.newContent !== undefined) {
    fs.writeFileSync(jail.resolveSafeTarget(item.toRel), item.newContent, 'utf-8');
  }
}

export function rollbackCompletedRenames(resolvedRoot: string, completedRenames: Array<{ fromRel: string; toRel: string }>): void {
  const rollbackErrors: string[] = [];
  for (let i = completedRenames.length - 1; i >= 0; i--) {
    const r = completedRenames[i];
    try {
      renameSpecCaseSafe({ rootDir: resolvedRoot, fromRel: r.toRel, toRel: r.fromRel });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      rollbackErrors.push(`${r.toRel} -> ${r.fromRel}: ${msg}`);
    }
  }
  if (rollbackErrors.length > 0) {
    process.stderr.write(`[aisdlc migrate] Rollback rename warnings:\n  ${rollbackErrors.join('\n  ')}\n`);
  }
}

/**
 * Executes pre-validated PDaC v5 spec renames & closed v1alpha2 frontmatter rewrites
 * with rollback of completed renames if any filesystem step fails.
 */
export function executePdacV5SpecPlan(rootDir: string, plan: SpecMigrationPlanItem[], dryRun = false): PdacV5MigrationResult {
  const resolvedRoot = path.resolve(rootDir);
  const jail = new FileSystemJailAdapter(resolvedRoot);
  const renamedFiles: string[] = [];
  const normalizedArtifacts: string[] = [];
  const strippedSet = new Set<string>();
  const completedRenames: Array<{ fromRel: string; toRel: string }> = [];

  try {
    for (const item of plan) {
      if (item.needsRewrite && item.migratedFrontmatter) {
        validateMigratedFrontmatterInMemory(item.migratedFrontmatter, item.fromRel, resolvedRoot);
      }
      item.strippedKeys.forEach((k) => strippedSet.add(k));
      if (item.needsRewrite) normalizedArtifacts.push(item.toRel);
      if (item.needsRename) renamedFiles.push(item.toRel);
      if (!dryRun) applySpecPlanItem(resolvedRoot, jail, item, completedRenames);
    }
  } catch (err) {
    rollbackCompletedRenames(resolvedRoot, completedRenames);
    throw err;
  }

  return {
    migratedCount: renamedFiles.length + normalizedArtifacts.length,
    renamedFiles,
    normalizedArtifacts,
    strippedLegacyKeys: [...strippedSet],
  };
}

/**
 * Migrates uppercase PDaC spec filenames and legacy v4 frontmatter to closed v1alpha2.
 */
export function migratePdacV5Artifacts(options: { rootDir?: string; dryRun?: boolean } = {}): PdacV5MigrationResult {
  const rootDir = options.rootDir || process.cwd();
  const plan = planPdacV5SpecMigration(rootDir);
  return executePdacV5SpecPlan(rootDir, plan, Boolean(options.dryRun));
}
