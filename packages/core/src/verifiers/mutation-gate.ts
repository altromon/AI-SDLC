/**
 * AI-SDLC: Blocking Mutation Testing Gate Engine (AISDLC007)
 * Evaluates Stryker mutation reports, enforces score floors and ratchet mode,
 * and confines all workspace paths and Stryker process invocations (SEC-REQ-086-01).
 */

import { spawnSync } from 'node:child_process';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type {
  MutationBaseline,
  MutationDiagnostic,
  MutationGateOptions,
  MutationGateResult,
  MutationPackageScore,
  MutationReportSummary,
  QualityBaseline,
  QualityPolicy,
} from '../types/index.js';
import { isPlainJsonObject } from '../utils/fs.js';
import { createDefaultQualityPolicy, parseQualityPolicy } from './quality-gate.js';

const MUTATE_ALLOWLIST_RE = /^[A-Za-z0-9_./*?,!{}\-]+$/;
const FORBIDDEN_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_STRYKER_STATUSES = new Set([
  'Killed',
  'Survived',
  'Timeout',
  'NoCoverage',
  'CompileError',
  'RuntimeError',
  'Ignored',
  'Pending',
]);

interface MutantTally {
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  compileError: number;
  ignored: number;
}

const STATUS_FIELD_MAP: Readonly<Record<string, keyof MutantTally>> = {
  Killed: 'killed',
  Survived: 'survived',
  Timeout: 'timeout',
  NoCoverage: 'noCoverage',
  CompileError: 'compileError',
  Ignored: 'ignored',
};

const ZERO_TALLY: Readonly<MutantTally> = {
  killed: 0,
  survived: 0,
  timeout: 0,
  noCoverage: 0,
  compileError: 0,
  ignored: 0,
};

const ZERO_MUTATION_METRICS = {
  ...ZERO_TALLY,
  score: 0,
  totalMutants: 0,
  packages: {} as Record<string, MutationPackageScore>,
};

export function isValidMutationScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

export function isWithinRealRoot(candidate: string, realRoot: string): boolean {
  const normCandidate = process.platform === 'win32' ? candidate.toLowerCase() : candidate;
  const normRoot = process.platform === 'win32' ? realRoot.toLowerCase() : realRoot;
  const rootPrefix = normRoot.endsWith(path.sep) ? normRoot : normRoot + path.sep;
  return normCandidate === normRoot || normCandidate.startsWith(rootPrefix);
}

export function resolveCanonicalCandidate(candidate: string, mustExist: boolean): string {
  try {
    if (fs.lstatSync(candidate).isSymbolicLink()) {
      throw new Error(`AISDLC007: Symlink target rejected: ${candidate}`);
    }
    return fs.realpathSync(candidate);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') throw err;
    if (mustExist) throw new Error(`AISDLC007: Required path does not exist: ${candidate}`);
    let ancestor = path.dirname(candidate);
    while (!fs.existsSync(ancestor)) {
      const parent = path.dirname(ancestor);
      if (parent === ancestor) break;
      ancestor = parent;
    }
    if (fs.lstatSync(ancestor).isSymbolicLink()) {
      throw new Error(`AISDLC007: Symlink ancestor rejected: ${ancestor}`);
    }
    return path.join(fs.realpathSync(ancestor), path.relative(ancestor, candidate));
  }
}

export function confineWorkspacePath(
  targetPath: string,
  rootDir: string,
  options: { mustExist?: boolean } = {}
): string {
  if (!targetPath || targetPath.includes('\0')) {
    throw new Error('AISDLC007: Invalid or empty workspace path');
  }
  const realRoot = fs.realpathSync(rootDir);
  const candidate = path.isAbsolute(targetPath)
    ? path.resolve(targetPath)
    : path.resolve(realRoot, targetPath);
  const canonical = resolveCanonicalCandidate(candidate, Boolean(options.mustExist));
  if (!isWithinRealRoot(canonical, realRoot)) {
    throw new Error(`AISDLC007: Path escapes confined workspace root: ${targetPath}`);
  }
  const relSegments = path.relative(realRoot, canonical).split(/[/\\]/).filter(Boolean);
  if (relSegments.some((seg) => /^\.git$/i.test(seg))) {
    throw new Error(`AISDLC007: Access to .git path is forbidden: ${targetPath}`);
  }
  return canonical;
}

export function validateMutatePatterns(mutate: string): string[] {
  if (typeof mutate !== 'string' || !MUTATE_ALLOWLIST_RE.test(mutate)) {
    throw new Error('AISDLC007: Invalid --mutate pattern (disallowed characters or empty value)');
  }
  const segments = mutate.split(',');
  for (const rawSegment of segments) {
    const pattern = rawSegment.replace(/^!/, '');
    const normalizedSegments = pattern.replace(/[{}]/g, '').split('/');
    const hasUnsafeSegment = normalizedSegments.some((seg) => /^(?:\.\.|\.git)$/i.test(seg));
    if (/^(?:$|-|\/)/.test(pattern) || hasUnsafeSegment) {
      throw new Error(`AISDLC007: Unsafe --mutate segment rejected: "${rawSegment}"`);
    }
  }
  return segments;
}

export function parseSafeJsonObject(rawJson: string, label: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(rawJson, (key, value: unknown) => {
    if (FORBIDDEN_JSON_KEYS.has(key)) {
      throw new Error(`AISDLC007: Forbidden key "${key}" detected in ${label}`);
    }
    return value;
  });
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`AISDLC007: ${label} must be a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

export function tallyFileMutants(
  fileEntry: unknown,
  totals: MutantTally,
  pkgTally: MutantTally
): void {
  if (!isPlainJsonObject(fileEntry) || !Array.isArray(fileEntry.mutants)) {
    throw new Error('AISDLC007: Invalid file entry or missing mutants array');
  }
  for (const mutant of fileEntry.mutants) {
    const status = (mutant as Record<string, unknown>)?.status;
    if (typeof status !== 'string' || !VALID_STRYKER_STATUSES.has(status)) {
      throw new Error(`AISDLC007: Unknown Stryker mutant status: ${String(status)}`);
    }
    const field = STATUS_FIELD_MAP[status];
    if (field) {
      totals[field] += 1;
      pkgTally[field] += 1;
    }
  }
}

export function buildPackageScores(byPackage: Map<string, MutantTally>): Record<string, MutationPackageScore> {
  const packages: Record<string, MutationPackageScore> = {};
  for (const [pkgName, tally] of byPackage.entries()) {
    const scored = tally.killed + tally.timeout + tally.survived + tally.noCoverage;
    if (scored > 0) {
      packages[pkgName] = {
        score: ((tally.killed + tally.timeout) / scored) * 100,
        totalMutants: scored,
      };
    }
  }
  return packages;
}

export function parseStrykerMutationReport(rawJson: string): MutationReportSummary {
  const parsed = parseSafeJsonObject(rawJson, 'Stryker mutation report');
  if (!isPlainJsonObject(parsed.files)) throw new Error('AISDLC007: Missing "files" object');
  const totals: MutantTally = { ...ZERO_TALLY };
  const byPackage = new Map<string, MutantTally>();
  for (const [fp, entry] of Object.entries(parsed.files)) {
    const pkg = /^(packages\/[^/]+)\//.exec(fp.replace(/\\/g, '/'))?.[1] ?? 'root';
    const tally = byPackage.get(pkg) ?? { ...ZERO_TALLY };
    byPackage.set(pkg, tally);
    tallyFileMutants(entry, totals, tally);
  }
  const totalMutants = totals.killed + totals.timeout + totals.survived + totals.noCoverage;
  if (totalMutants === 0) throw new Error('AISDLC007: Report contains 0 scored mutants');
  const score = ((totals.killed + totals.timeout) / totalMutants) * 100;
  return { ...totals, score, totalMutants, packages: buildPackageScores(byPackage), updatedAt: new Date().toISOString() };
}

export function buildStrykerSpawnArgs(options: MutationGateOptions, realRoot: string): string[] {
  if (options.mutate !== undefined) validateMutatePatterns(options.mutate);
  const strykerEntry = confineWorkspacePath(
    path.join('node_modules', '@stryker-mutator', 'core', 'bin', 'stryker'),
    realRoot,
    { mustExist: true }
  );
  const resolvedConfig = confineWorkspacePath(
    options.configPath || 'stryker.config.mjs',
    realRoot,
    { mustExist: true }
  );
  const args = [strykerEntry, 'run', resolvedConfig];
  if (options.mutate !== undefined) args.push('--mutate', options.mutate);
  if (options.incremental) args.push('--incremental');
  return args;
}

export function runStrykerMutation(
  options: MutationGateOptions = {}
): { ok: boolean; exitCode: number; error?: string } {
  try {
    const realRoot = fs.realpathSync(options.rootDir || process.cwd());
    const spawnArgs = buildStrykerSpawnArgs(options, realRoot);
    const proc = spawnSync(process.execPath, spawnArgs, {
      cwd: realRoot,
      shell: false,
      stdio: 'pipe',
      encoding: 'utf-8',
    });
    const exitCode = proc.status ?? 1;
    const ok = exitCode === 0 && !proc.error;
    if (ok) return { ok: true, exitCode: 0 };
    const errMsg = proc.error?.message || (proc.stderr || `Stryker exited with code ${exitCode}`).trim();
    return { ok: false, exitCode, error: errMsg };
  } catch (err) {
    return { ok: false, exitCode: 1, error: (err as Error).message };
  }
}

export function atomicRenameJsonFile(targetFile: string, payload: unknown): void {
  const dir = path.dirname(targetFile);
  fs.mkdirSync(dir, { recursive: true });
  const tmpFile = path.join(dir, `.quality-baseline.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2) + '\n', 'utf-8');
    fs.renameSync(tmpFile, targetFile);
  } catch (err) {
    if (fs.existsSync(tmpFile)) fs.rmSync(tmpFile, { force: true });
    throw err;
  }
}

export function readExistingQualityBaseline(confinedPath: string): QualityBaseline | null {
  if (!fs.existsSync(confinedPath)) return null;
  const parsed = parseSafeJsonObject(fs.readFileSync(confinedPath, 'utf-8'), 'quality-baseline.json');
  const violations = Array.isArray(parsed.violations) ? parsed.violations : [];
  return {
    version: typeof parsed.version === 'string' ? parsed.version : '1.0',
    generatedAt: typeof parsed.generatedAt === 'string' ? parsed.generatedAt : new Date().toISOString(),
    totalViolations: typeof parsed.totalViolations === 'number' ? parsed.totalViolations : violations.length,
    violations: violations as QualityBaseline['violations'],
    ...(parsed.mutation !== undefined ? { mutation: parsed.mutation as MutationBaseline } : {}),
  };
}

export function writeMutationBaseline(
  baselineFile: string,
  rootDir: string,
  mutation: MutationBaseline
): QualityBaseline {
  if (!isValidMutationScore(mutation.score)) {
    throw new Error(`AISDLC007: Refusing to persist invalid mutation score: ${String(mutation.score)}`);
  }
  const confinedPath = confineWorkspacePath(baselineFile, rootDir);
  const existing = readExistingQualityBaseline(confinedPath);
  const nextBaseline: QualityBaseline = {
    version: existing?.version ?? '1.0',
    generatedAt: existing?.generatedAt ?? new Date().toISOString(),
    totalViolations: existing?.totalViolations ?? 0,
    violations: existing?.violations ?? [],
    mutation,
  };
  atomicRenameJsonFile(confinedPath, nextBaseline);
  return nextBaseline;
}

export function buildBlockedMutationResult(
  reportPath: string,
  ratchetActive: boolean,
  diagnostics: MutationDiagnostic[],
  summary?: Partial<MutationReportSummary>,
  scores?: { baselineScore?: number; minMutationScore?: number }
): MutationGateResult {
  return {
    ...ZERO_MUTATION_METRICS,
    ...summary,
    ...scores,
    success: false,
    gate: 'AISDLC007',
    state: 'GATE-BLOCKED',
    ratchetActive,
    baselineUpdated: false,
    reportPath,
    diagnostics,
  };
}

export function evaluateMutationThresholds(
  summary: MutationReportSummary,
  ratchetActive: boolean,
  baselineScore?: number,
  minScore?: number
): MutationDiagnostic[] {
  if (minScore !== undefined && !isValidMutationScore(minScore)) {
    throw new Error(`AISDLC007: Invalid min_mutation_score: ${String(minScore)}`);
  }
  const diags: MutationDiagnostic[] = [];
  const s = summary.score;
  if (minScore !== undefined && s < minScore) {
    diags.push({ code: 'AISDLC007', severity: 'error', currentScore: s, minScore, delta: s - minScore, message: `Score ${s.toFixed(2)}% < min ${minScore.toFixed(2)}%` });
  }
  if (ratchetActive && baselineScore !== undefined && s < baselineScore) {
    diags.push({ code: 'AISDLC007', severity: 'error', currentScore: s, baselineScore, delta: s - baselineScore, message: `Score regressed ${baselineScore.toFixed(2)}% -> ${s.toFixed(2)}%` });
  }
  return diags;
}

export function resolveMutationGateInputs(options: MutationGateOptions, realRoot: string): {
  policy: QualityPolicy;
  confinedReportPath: string;
  confinedBaselinePath: string;
  ratchetActive: boolean;
} {
  if (options.mutate !== undefined) validateMutatePatterns(options.mutate);
  if (options.configPath !== undefined) confineWorkspacePath(options.configPath, realRoot);
  const policyFile = confineWorkspacePath(options.policyPath || 'quality-policy.yaml', realRoot, {
    mustExist: Boolean(options.policyPath),
  });
  const policy = fs.existsSync(policyFile)
    ? parseQualityPolicy(fs.readFileSync(policyFile, 'utf-8'))
    : createDefaultQualityPolicy();
  const mt = policy.mutation_testing;
  return {
    policy,
    confinedReportPath: confineWorkspacePath(options.reportPath || mt?.report_path || 'reports/mutation/mutation.json', realRoot),
    confinedBaselinePath: confineWorkspacePath(options.baselinePath || 'quality-baseline.json', realRoot),
    ratchetActive: options.ratchet ?? Boolean(policy.ratchet_mode || mt?.break_on_regression),
  };
}

export function evaluateMutationReportFile(
  options: MutationGateOptions,
  realRoot: string,
  inputs: { policy: QualityPolicy; confinedReportPath: string; confinedBaselinePath: string; ratchetActive: boolean }
): MutationGateResult {
  const { policy, confinedReportPath: reportPath, confinedBaselinePath: baselinePath, ratchetActive } = inputs;
  const summary = parseStrykerMutationReport(fs.readFileSync(reportPath, 'utf-8'));
  const mutation = readExistingQualityBaseline(baselinePath)?.mutation;
  if (mutation !== undefined && !isValidMutationScore(mutation.score)) {
    throw new Error(`AISDLC007: Invalid baseline.mutation.score: ${String(mutation.score)}`);
  }
  const scores = { baselineScore: mutation?.score, minMutationScore: policy.mutation_testing?.min_mutation_score };
  const diags = evaluateMutationThresholds(summary, ratchetActive, scores.baselineScore, scores.minMutationScore);
  if (diags.length > 0) return buildBlockedMutationResult(reportPath, ratchetActive, diags, summary, scores);
  const baselineUpdated = Boolean(options.updateBaseline);
  if (baselineUpdated) {
    const { compileError: _c, ignored: _i, ...block } = summary;
    writeMutationBaseline(baselinePath, realRoot, block);
  }
  return { ...summary, ...scores, success: true, gate: 'AISDLC007', state: 'GATE-PASSED', ratchetActive, baselineUpdated, reportPath, diagnostics: [] };
}

export function verifyMutationGate(options: MutationGateOptions = {}): MutationGateResult {
  let reportPath = options.reportPath || 'reports/mutation/mutation.json';
  let ratchet = Boolean(options.ratchet);
  const fail = (message: string) =>
    buildBlockedMutationResult(reportPath, ratchet, [{ code: 'AISDLC007', severity: 'error', message }]);
  try {
    const realRoot = fs.realpathSync(options.rootDir || process.cwd());
    const inputs = resolveMutationGateInputs(options, realRoot);
    reportPath = inputs.confinedReportPath;
    ratchet = inputs.ratchetActive;
    if (options.run === true || (options.run !== false && !options.reportPath)) {
      const runRes = runStrykerMutation({ ...options, rootDir: realRoot });
      if (!runRes.ok) return fail(runRes.error || 'Stryker execution failed');
    }
    if (!fs.existsSync(reportPath)) return fail(`AISDLC007: Mutation report not found at ${reportPath}`);
    return evaluateMutationReportFile(options, realRoot, inputs);
  } catch (err) {
    return fail((err as Error).message);
  }
}
