/**
 * AI-SDLC: Blocking Mutation Testing Gate Engine (AISDLC007)
 * Evaluates polyglot mutation reports across 6 engines, enforces score floors and
 * per-engine ratchet mode, and confines all workspace paths and subprocesses (SEC-REQ-086-01, SEC-REQ-087-01, SEC-REQ-087-02).
 */

import { spawnSync } from 'node:child_process';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  MUTATION_ENGINE_IDS,
  type MutationBaseline,
  type MutationDiagnostic,
  type MutationEngineId,
  type MutationEngineResult,
  type MutationEngineTarget,
  type MutationGateOptions,
  type MutationGateResult,
  type MutationPackageScore,
  type MutationReportSummary,
  type PerEngineMutationBaseline,
  type QualityBaseline,
  type QualityPolicy,
} from '../types/index.js';
import { isPlainJsonObject } from '../utils/fs.js';
import {
  assertNonNegativeSafeInt,
  assertValidMutationEngineId,
  buildPackageScores,
  isValidMutationScore,
  normalizeMutationReport,
  parseSafeJsonObject,
  parseStrykerElementsReport,
  readConfinedMutationReport,
  type MutantTally,
} from './mutation-normalizers.js';
import {
  confineWorkspacePath,
  detectMutationEngineTargets,
  isWithinRealRoot,
  resolveCanonicalCandidate,
  resolveMutationEngineReportPath,
  runMutationEngine,
  shouldRunMutationEngine,
} from './mutation-runner.js';
import { createDefaultQualityPolicy, parseQualityPolicy } from './quality-gate.js';

export {
  confineWorkspacePath,
  isValidMutationScore,
  isWithinRealRoot,
  parseSafeJsonObject,
  resolveCanonicalCandidate,
  buildPackageScores,
};

const MUTATE_ALLOWLIST_RE = /^[A-Za-z0-9_./*?,!{}\-]+$/;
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
const VALID_ENGINE_SET: ReadonlySet<string> = new Set(MUTATION_ENGINE_IDS);

const STATUS_FIELD_MAP: Readonly<Record<string, keyof MutantTally>> = {
  Killed: 'killed',
  Survived: 'survived',
  Timeout: 'timeout',
  NoCoverage: 'noCoverage',
  CompileError: 'compileError',
  Ignored: 'ignored',
};

const ZERO_MUTATION_METRICS = {
  killed: 0,
  survived: 0,
  timeout: 0,
  noCoverage: 0,
  compileError: 0,
  ignored: 0,
  score: 0,
  totalMutants: 0,
  packages: {} as Record<string, MutationPackageScore>,
};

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

export function parseStrykerMutationReport(rawJson: string): MutationReportSummary {
  return parseStrykerElementsReport(rawJson, 'stryker-js');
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
    const stdoutTail = (proc.stdout || '').trim().slice(-2500);
    const stderrText = (proc.stderr || '').trim();
    const combined = [stdoutTail, stderrText].filter(Boolean).join('\n');
    const errMsg = proc.error?.message || combined || `Stryker exited with code ${exitCode}`;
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

function validatePackagesMap(packages: unknown, label: string): void {
  if (packages === undefined) return;
  if (!isPlainJsonObject(packages)) {
    throw new Error(`AISDLC007: Invalid ${label}.packages object`);
  }
  for (const [pkgName, entry] of Object.entries(packages)) {
    if (!isPlainJsonObject(entry) || !isValidMutationScore(entry.score)) {
      throw new Error(`AISDLC007: Invalid ${label}.packages["${pkgName}"].score`);
    }
    assertNonNegativeSafeInt(entry.totalMutants, `${label}.packages["${pkgName}"].totalMutants`);
  }
}

function validateBaselineBlock(block: unknown, label: string, requireScore: boolean): void {
  if (!isPlainJsonObject(block)) {
    throw new Error(`AISDLC007: Invalid ${label} baseline object`);
  }
  if (requireScore || block.score !== undefined) {
    if (!isValidMutationScore(block.score)) {
      throw new Error(`AISDLC007: Invalid ${label}.score: ${String(block.score)}`);
    }
  }
  const countFields = ['killed', 'survived', 'timeout', 'noCoverage', 'totalMutants'] as const;
  for (const field of countFields) {
    if (block[field] !== undefined) {
      assertNonNegativeSafeInt(block[field], `${label}.${field}`);
    }
  }
  validatePackagesMap(block.packages, label);
}

function validateEnginesMap(engines: unknown): void {
  if (!isPlainJsonObject(engines)) {
    throw new Error('AISDLC007: baseline.mutation.engines must be a plain object');
  }
  const keys = Object.keys(engines);
  if (keys.length === 0) {
    throw new Error('AISDLC007: baseline.mutation.engines must not be empty');
  }
  for (const key of keys) {
    if (!VALID_ENGINE_SET.has(key)) {
      throw new Error(`AISDLC007: Unknown engine key "${key}" in baseline.mutation.engines`);
    }
    validateBaselineBlock(engines[key], `baseline.mutation.engines.${key}`, true);
  }
}

export function validatePerEngineBaselines(mutation: unknown): void {
  if (mutation === undefined) return;
  if (!isPlainJsonObject(mutation)) {
    throw new Error('AISDLC007: Invalid baseline.mutation object');
  }
  if (mutation.engines === undefined || mutation.score !== undefined) {
    validateBaselineBlock(mutation, 'baseline.mutation', mutation.engines === undefined);
  }
  if (mutation.engines !== undefined) {
    validateEnginesMap(mutation.engines);
  }
}

export function resolveEngineBaselineScore(
  mutation: MutationBaseline | undefined,
  engine: MutationEngineId
): number | undefined {
  if (mutation === undefined) return undefined;
  validatePerEngineBaselines(mutation);
  if (engine === 'stryker-js') {
    const engScore = mutation.engines?.['stryker-js']?.score;
    const topScore = mutation.score;
    if (engScore !== undefined && topScore !== undefined && Math.abs(engScore - topScore) > 1e-9) {
      throw new Error(
        `AISDLC007: Conflicting legacy top-level mutation.score (${topScore}) vs mutation.engines['stryker-js'].score (${engScore})`
      );
    }
    return engScore ?? topScore;
  }
  return mutation.engines?.[engine]?.score;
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

function toPerEngineBaselineEntry(summary: MutationReportSummary, nowIso: string): PerEngineMutationBaseline {
  return {
    score: summary.score,
    killed: summary.killed,
    survived: summary.survived,
    timeout: summary.timeout,
    noCoverage: summary.noCoverage,
    totalMutants: summary.totalMutants,
    ...(Object.keys(summary.packages).length > 0 ? { packages: summary.packages } : {}),
    updatedAt: nowIso,
  };
}

function legacyStrykerBaselineEntry(m: MutationBaseline, nowIso: string): PerEngineMutationBaseline {
  return {
    score: m.score!,
    killed: m.killed ?? 0,
    survived: m.survived ?? 0,
    timeout: m.timeout ?? 0,
    noCoverage: m.noCoverage ?? 0,
    totalMutants: m.totalMutants ?? 0,
    ...(m.packages ? { packages: m.packages } : {}),
    updatedAt: m.updatedAt ?? nowIso,
  };
}

function seedExistingEngines(
  existingMutation: MutationBaseline | undefined,
  nowIso: string
): Partial<Record<MutationEngineId, PerEngineMutationBaseline>> {
  const engines: Partial<Record<MutationEngineId, PerEngineMutationBaseline>> = {};
  for (const id of MUTATION_ENGINE_IDS) {
    const entry = existingMutation?.engines?.[id];
    if (entry) engines[id] = entry;
  }
  if (!engines['stryker-js'] && existingMutation?.score !== undefined) {
    engines['stryker-js'] = legacyStrykerBaselineEntry(existingMutation, nowIso);
  }
  return engines;
}

function mergeEngineUpdates(
  engines: Partial<Record<MutationEngineId, PerEngineMutationBaseline>>,
  updates: Partial<Record<MutationEngineId, MutationReportSummary>>,
  nowIso: string
): MutationBaseline {
  for (const id of MUTATION_ENGINE_IDS) {
    const summary = updates[id];
    if (!summary) continue;
    if (!isValidMutationScore(summary.score)) {
      throw new Error(`AISDLC007: Refusing to persist invalid mutation score for ${id}: ${String(summary.score)}`);
    }
    engines[id] = toPerEngineBaselineEntry(summary, nowIso);
  }
  const stryker = engines['stryker-js'];
  return stryker ? { ...stryker, engines } : { updatedAt: nowIso, engines };
}

export function writePerEngineMutationBaseline(
  baselineFile: string,
  updates: Partial<Record<MutationEngineId, MutationReportSummary>>,
  rootDir: string
): QualityBaseline {
  const confinedPath = confineWorkspacePath(baselineFile, rootDir);
  const existing = readExistingQualityBaseline(confinedPath);
  if (existing?.mutation !== undefined) validatePerEngineBaselines(existing.mutation);
  const nowIso = new Date().toISOString();
  const engines = seedExistingEngines(existing?.mutation, nowIso);
  const nextMutation = mergeEngineUpdates(engines, updates, nowIso);
  const nextBaseline: QualityBaseline = {
    version: existing?.version ?? '1.0',
    generatedAt: existing?.generatedAt ?? nowIso,
    totalViolations: existing?.totalViolations ?? 0,
    violations: existing?.violations ?? [],
    mutation: nextMutation,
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
  const score = summary.score;
  if (minScore !== undefined && score < minScore) {
    const msg = `Score ${score.toFixed(2)}% < min ${minScore.toFixed(2)}%`;
    diags.push({ code: 'AISDLC007', severity: 'error', currentScore: score, minScore, delta: score - minScore, message: msg });
  }
  if (ratchetActive && baselineScore !== undefined && score < baselineScore) {
    const msg = `Score regressed ${baselineScore.toFixed(2)}% -> ${score.toFixed(2)}%`;
    diags.push({ code: 'AISDLC007', severity: 'error', currentScore: score, baselineScore, delta: score - baselineScore, message: msg });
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

function resolveTargetEngines(options: MutationGateOptions, realRoot: string): MutationEngineTarget[] {
  const detected = detectMutationEngineTargets(realRoot);
  if (options.engine !== undefined) {
    const valid = assertValidMutationEngineId(options.engine);
    const matched = detected.find((t) => t.engine === valid);
    return [{ engine: valid, stackRoot: matched?.stackRoot ?? realRoot }];
  }
  if (options.reportPath) {
    return [{ engine: 'stryker-js', stackRoot: realRoot }];
  }
  if (detected.length === 0) {
    throw new Error(
      `AISDLC007: No supported mutation testing stack was detected. Re-run with --engine <${MUTATION_ENGINE_IDS.join('|')}>.`
    );
  }
  return detected;
}

function buildEngineFailure(
  engine: MutationEngineId,
  reportPath: string,
  message: string,
  summary?: MutationReportSummary,
  scores?: { baselineScore?: number; minMutationScore?: number },
  diags?: MutationDiagnostic[]
): MutationEngineResult {
  const diagnostics: MutationDiagnostic[] =
    diags && diags.length > 0
      ? diags.map((d) => ({ ...d, engine, message: `[${engine}] ${d.message}` }))
      : [{ code: 'AISDLC007', severity: 'error', engine, message }];
  return {
    ...ZERO_MUTATION_METRICS,
    ...summary,
    ...scores,
    engine,
    success: false,
    state: 'GATE-BLOCKED',
    reportPath,
    diagnostics,
  };
}

function resolveReportForTarget(
  target: MutationEngineTarget,
  options: MutationGateOptions,
  realRoot: string,
  policy: QualityPolicy
): { ok: true; reportPath: string } | { ok: false; reportPath: string; error: string } {
  const { engine, stackRoot } = target;
  const candidate = options.reportPath
    ? confineWorkspacePath(options.reportPath, realRoot)
    : resolveMutationEngineReportPath(engine, realRoot, stackRoot, policy);
  if (!shouldRunMutationEngine(options, fs.existsSync(candidate))) {
    return { ok: true, reportPath: candidate };
  }
  const runRes = runMutationEngine(engine, realRoot, options, stackRoot);
  if (!runRes.success) {
    return { ok: false, reportPath: runRes.reportPath, error: runRes.error || `${engine} failed` };
  }
  return { ok: true, reportPath: runRes.reportPath };
}

function evaluateNormalizedEngineReport(
  engine: MutationEngineId,
  reportPath: string,
  ratchetActive: boolean,
  existingMutation: MutationBaseline | undefined,
  minScore?: number
): { result: MutationEngineResult; summary?: MutationReportSummary } {
  const summary = normalizeMutationReport(engine, readConfinedMutationReport(reportPath, engine));
  const baselineScore = resolveEngineBaselineScore(existingMutation, engine);
  const diags = evaluateMutationThresholds(summary, ratchetActive, baselineScore, minScore);
  if (diags.length > 0) {
    return { result: buildEngineFailure(engine, reportPath, diags[0]!.message, summary, { baselineScore, minMutationScore: minScore }, diags) };
  }
  return { summary, result: { ...summary, engine, success: true, state: 'GATE-PASSED', baselineScore, minMutationScore: minScore, reportPath, diagnostics: [] } };
}

function evaluateSingleEngineTarget(
  target: MutationEngineTarget,
  options: MutationGateOptions,
  realRoot: string,
  inputs: { policy: QualityPolicy; confinedBaselinePath: string; ratchetActive: boolean },
  existingMutation: MutationBaseline | undefined
): { result: MutationEngineResult; summary?: MutationReportSummary } {
  const { engine } = target;
  const minScore = inputs.policy.mutation_testing?.min_mutation_score;
  let reportPath = '';
  try {
    const resolved = resolveReportForTarget(target, options, realRoot, inputs.policy);
    reportPath = resolved.reportPath;
    if (!resolved.ok) return { result: buildEngineFailure(engine, reportPath, resolved.error) };
    return evaluateNormalizedEngineReport(engine, reportPath, inputs.ratchetActive, existingMutation, minScore);
  } catch (err) {
    const hint = options.reportPath && !options.engine && engine === 'stryker-js'
      ? ' Hint: if this report belongs to another mutation engine, re-run with --engine <stryker-net|pitest|mutmut|cargo-mutants|gremlins>.'
      : '';
    return { result: buildEngineFailure(engine, reportPath, `${(err as Error).message}${hint}`) };
  }
}

function sumEngineCounts(engineResults: MutationEngineResult[]): {
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  compileError: number;
  ignored: number;
  totalMutants: number;
} {
  const totals = { killed: 0, survived: 0, timeout: 0, noCoverage: 0, compileError: 0, ignored: 0, totalMutants: 0 };
  for (const r of engineResults) {
    totals.killed += r.killed;
    totals.survived += r.survived;
    totals.timeout += r.timeout;
    totals.noCoverage += r.noCoverage;
    totals.compileError += r.compileError;
    totals.ignored += r.ignored;
    totals.totalMutants += r.totalMutants;
  }
  return totals;
}

function aggregateEngineResults(
  engineResults: MutationEngineResult[],
  ratchetActive: boolean,
  baselineUpdated: boolean
): MutationGateResult {
  if (engineResults.length === 1) {
    return { ...engineResults[0]!, gate: 'AISDLC007', ratchetActive, baselineUpdated, engines: engineResults };
  }
  const allPassed = engineResults.every((r) => r.success);
  return {
    success: allPassed,
    gate: 'AISDLC007',
    state: allPassed ? 'GATE-PASSED' : 'GATE-BLOCKED',
    engines: engineResults,
    score: Math.min(...engineResults.map((r) => r.score)),
    ...sumEngineCounts(engineResults),
    packages: {},
    ratchetActive,
    baselineUpdated,
    reportPath: engineResults[0]?.reportPath ?? 'reports/mutation/mutation.json',
    diagnostics: engineResults.flatMap((r) => r.diagnostics),
  };
}

function persistPerEngineBaselineUpdates(
  evaluated: Array<{ result: MutationEngineResult; summary?: MutationReportSummary }>,
  baselinePath: string,
  realRoot: string
): void {
  const updates: Partial<Record<MutationEngineId, MutationReportSummary>> = {};
  for (const item of evaluated) {
    if (item.summary) updates[item.result.engine] = item.summary;
  }
  writePerEngineMutationBaseline(baselinePath, updates, realRoot);
}

function evaluateAndPersistTargets(
  options: MutationGateOptions,
  realRoot: string,
  inputs: { policy: QualityPolicy; confinedBaselinePath: string; ratchetActive: boolean }
): MutationGateResult {
  const targets = resolveTargetEngines(options, realRoot);
  const existing = readExistingQualityBaseline(inputs.confinedBaselinePath);
  if (existing?.mutation !== undefined) validatePerEngineBaselines(existing.mutation);
  const evaluated = targets.map((t) =>
    evaluateSingleEngineTarget(t, options, realRoot, inputs, existing?.mutation)
  );
  const results = evaluated.map((e) => e.result);
  const baselineUpdated = Boolean(options.updateBaseline && results.every((r) => r.success));
  if (baselineUpdated) {
    persistPerEngineBaselineUpdates(evaluated, inputs.confinedBaselinePath, realRoot);
  }
  return aggregateEngineResults(results, inputs.ratchetActive, baselineUpdated);
}

export function verifyMutationGate(options: MutationGateOptions = {}): MutationGateResult {
  let reportPath = options.reportPath || 'reports/mutation/mutation.json';
  let ratchet = Boolean(options.ratchet);
  try {
    if (options.engine !== undefined) assertValidMutationEngineId(options.engine);
    const realRoot = fs.realpathSync(options.rootDir || process.cwd());
    const inputs = resolveMutationGateInputs(options, realRoot);
    reportPath = inputs.confinedReportPath;
    ratchet = inputs.ratchetActive;
    return evaluateAndPersistTargets(options, realRoot, inputs);
  } catch (err) {
    return buildBlockedMutationResult(reportPath, ratchet, [{ code: 'AISDLC007', severity: 'error', message: (err as Error).message }]);
  }
}
