/**
 * AI-SDLC: Polyglot Mutation Stack Detector & Safe Subprocess Runner (AISDLC007)
 * Static 6-engine registry, symlink-safe workspace-confined stack detection,
 * trusted-PATH shell:false execution, Windows .exe-only guard, and report freshness check (SEC-REQ-087-01).
 */

import { execFile, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  MUTATION_ENGINE_IDS,
  type MutationEngineId,
  type MutationEngineTarget,
  type MutationGateOptions,
  type QualityPolicy,
} from '../types/index.js';
import { assertValidMutationEngineId, parseMutmutReport } from './mutation-normalizers.js';
import { POLYGLOT_EXCLUDED_DIR_SET } from './polyglot-registry.js';

export interface MutationEngineSpec {
  id: MutationEngineId;
  stack: string;
  executable: string;
  staticArgs: readonly string[];
  acceptableExitCodes: readonly number[];
  defaultReportPaths: readonly string[];
  installRemediation: string;
}

export interface MutationToolProbeResult {
  engine: MutationEngineId;
  available: boolean;
  executablePath?: string;
  remediation: string;
  error?: string;
}

export interface MutationRunResult {
  success: boolean;
  reportPath: string;
  exitCode?: number;
  error?: string;
}

const EXTRA_EXCLUDED_DIRS: ReadonlySet<string> = new Set([
  ...POLYGLOT_EXCLUDED_DIR_SET,
  'StrykerOutput',
  'mutants.out',
  'fixtures',
  'scratch',
  'out',
  '.agent',
  '.github',
]);

const DANGEROUS_ENV_VARS = [
  'NODE_OPTIONS',
  'NODE_PATH',
  'LD_PRELOAD',
  'DYLD_INSERT_LIBRARIES',
  'GIT_EXEC_PATH',
  'PYTHONSTARTUP',
  'PYTHONPATH',
  'ComSpec',
  'COMSPEC',
] as const;

const STRYKER_CONFIG_FILES = [
  'stryker.config.mjs',
  'stryker.config.js',
  'stryker.config.cjs',
  'stryker.config.json',
  'stryker.conf.mjs',
  'stryker.conf.js',
  'stryker.conf.json',
] as const;

const MUTMUT_EXIT_CODES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;

export const MUTATION_ENGINE_REGISTRY: ReadonlyMap<MutationEngineId, MutationEngineSpec> = new Map([
  [
    'stryker-js',
    {
      id: 'stryker-js',
      stack: 'TypeScript / JavaScript',
      executable: 'node',
      staticArgs: ['run'],
      acceptableExitCodes: [0],
      defaultReportPaths: ['reports/mutation/mutation.json'],
      installRemediation: 'pnpm add -D @stryker-mutator/core @stryker-mutator/vitest-runner',
    },
  ],
  [
    'stryker-net',
    {
      id: 'stryker-net',
      stack: 'C# / .NET',
      executable: 'dotnet',
      staticArgs: ['stryker', '--reporter', 'json'],
      acceptableExitCodes: [0],
      defaultReportPaths: ['StrykerOutput/reports/mutation-report.json'],
      installRemediation: 'dotnet tool install -g dotnet-stryker',
    },
  ],
  [
    'pitest',
    {
      id: 'pitest',
      stack: 'Java / Kotlin',
      executable: 'mvn',
      staticArgs: ['test-compile', 'org.pitest:pitest-maven:mutationCoverage', '-DoutputFormats=XML'],
      acceptableExitCodes: [0],
      defaultReportPaths: ['target/pit-reports/mutations.xml', 'build/reports/pitest/mutations.xml'],
      installRemediation:
        "Install Maven ('mvn') with org.pitest:pitest-maven or Gradle ('gradle') with info.solidsoft.pitest (on Windows, Maven/Gradle .cmd/.bat launchers are blocked; generate mutations.xml and run aisdlc verify mutation --engine pitest --report <path>)",
    },
  ],
  [
    'mutmut',
    {
      id: 'mutmut',
      stack: 'Python',
      executable: 'mutmut',
      staticArgs: ['run'],
      acceptableExitCodes: MUTMUT_EXIT_CODES,
      defaultReportPaths: ['reports/mutation/mutmut.json', 'mutmut-results.json'],
      installRemediation: 'pip install mutmut',
    },
  ],
  [
    'cargo-mutants',
    {
      id: 'cargo-mutants',
      stack: 'Rust',
      executable: 'cargo',
      staticArgs: ['mutants'],
      acceptableExitCodes: [0, 2, 3],
      defaultReportPaths: ['mutants.out/outcomes.json'],
      installRemediation: 'cargo install cargo-mutants',
    },
  ],
  [
    'gremlins',
    {
      id: 'gremlins',
      stack: 'Go',
      executable: 'gremlins',
      staticArgs: ['unleash', '--output', 'reports/mutation/gremlins.json'],
      acceptableExitCodes: [0, 10],
      defaultReportPaths: ['reports/mutation/gremlins.json'],
      installRemediation: 'go install github.com/go-gremlins/gremlins/cmd/gremlins@latest',
    },
  ],
]);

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

export function shouldRunMutationEngine(options: MutationGateOptions, defaultReportExists: boolean): boolean {
  if (options.run === true) return true;
  if (options.run === false || Boolean(options.reportPath)) return false;
  if (Boolean(options.incremental) || Boolean(options.mutate)) return true;
  return !defaultReportExists;
}

const ENGINE_MARKER_RULES: ReadonlyArray<{
  engine: MutationEngineId;
  matches: (files: ReadonlySet<string>) => boolean;
}> = [
  { engine: 'stryker-js', matches: (f) => f.has('package.json') && STRYKER_CONFIG_FILES.some((c) => f.has(c)) },
  { engine: 'stryker-net', matches: (f) => Array.from(f).some((n) => /\.(csproj|sln|slnx)$/i.test(n)) },
  { engine: 'pitest', matches: (f) => ['pom.xml', 'build.gradle', 'build.gradle.kts'].some((n) => f.has(n)) },
  { engine: 'mutmut', matches: (f) => ['pyproject.toml', 'setup.cfg', 'requirements.txt', 'Pipfile'].some((n) => f.has(n)) },
  { engine: 'cargo-mutants', matches: (f) => f.has('Cargo.toml') },
  { engine: 'gremlins', matches: (f) => f.has('go.mod') },
];

function readRegularFileSet(dir: string): ReadonlySet<string> | null {
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    return new Set(entries.filter((e) => !e.isSymbolicLink() && e.isFile()).map((e) => e.name));
  } catch {
    return null;
  }
}

function matchEnginesInDir(dir: string): MutationEngineId[] {
  const files = readRegularFileSet(dir);
  if (!files) return [];
  return ENGINE_MARKER_RULES.filter((rule) => rule.matches(files)).map((rule) => rule.engine);
}

function tryConfineExistingDir(dir: string, realRoot: string): string | null {
  try {
    return confineWorkspacePath(dir, realRoot, { mustExist: true });
  } catch {
    return null;
  }
}

function enqueueChildDirs(
  confined: string,
  depth: number,
  queue: Array<{ dir: string; depth: number }>
): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(confined, { withFileTypes: true });
  } catch {
    return;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (!entry.isSymbolicLink() && entry.isDirectory() && !EXTRA_EXCLUDED_DIRS.has(entry.name)) {
      queue.push({ dir: path.join(confined, entry.name), depth: depth + 1 });
    }
  }
}

function collectCandidateDirs(realRoot: string, maxDepth = 3): Array<{ dir: string; depth: number; relPosix: string }> {
  const queue: Array<{ dir: string; depth: number }> = [{ dir: realRoot, depth: 0 }];
  const visited = new Set<string>();
  const collected: Array<{ dir: string; depth: number; relPosix: string }> = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const confined = tryConfineExistingDir(current.dir, realRoot);
    if (!confined || visited.has(confined)) continue;
    visited.add(confined);
    collected.push({ dir: confined, depth: current.depth, relPosix: path.relative(realRoot, confined).replace(/\\/g, '/') });
    if (current.depth < maxDepth) {
      enqueueChildDirs(confined, current.depth, queue);
    }
  }
  return collected;
}

export function detectMutationEngineTargets(rootDir: string): MutationEngineTarget[] {
  const realRoot = fs.realpathSync(rootDir);
  const dirs = collectCandidateDirs(realRoot, 3);
  dirs.sort((a, b) => a.depth - b.depth || a.relPosix.localeCompare(b.relPosix));
  const found = new Map<MutationEngineId, string>();
  for (const item of dirs) {
    for (const engine of matchEnginesInDir(item.dir)) {
      if (!found.has(engine)) found.set(engine, item.dir);
    }
  }
  return MUTATION_ENGINE_IDS
    .filter((id) => found.has(id))
    .map((id) => ({ engine: id, stackRoot: found.get(id)! }));
}

export function detectMutationEngines(rootDir: string): MutationEngineId[] {
  return detectMutationEngineTargets(rootDir).map((t) => t.engine);
}

function findNewestTimestampedReport(
  parentDir: string,
  relFile: string,
  realRoot: string
): string | null {
  let confinedParent: string;
  try {
    confinedParent = confineWorkspacePath(parentDir, realRoot, { mustExist: true });
  } catch {
    return null;
  }
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(confinedParent, { withFileTypes: true });
  } catch {
    return null;
  }
  const validDirs: Array<{ name: string; reportFile: string }> = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink() || !entry.isDirectory()) continue;
    try {
      const subDir = confineWorkspacePath(path.join(confinedParent, entry.name), realRoot, { mustExist: true });
      const reportFile = confineWorkspacePath(path.join(subDir, relFile), realRoot, { mustExist: true });
      if (fs.statSync(reportFile).isFile()) {
        validDirs.push({ name: entry.name, reportFile });
      }
    } catch {
      // Ignore empty or non-confined subdirectories
    }
  }
  validDirs.sort((a, b) => b.name.localeCompare(a.name));
  return validDirs[0]?.reportFile ?? null;
}

function findExistingReportInBase(
  engine: MutationEngineId,
  baseDir: string,
  realRoot: string,
  policy?: QualityPolicy
): string | null {
  const candidates = getDefaultCandidatesForEngine(engine, policy);
  for (const rel of candidates) {
    try {
      const confined = confineWorkspacePath(path.join(baseDir, rel), realRoot, { mustExist: true });
      if (fs.statSync(confined).isFile()) return confined;
    } catch {
      // Try next candidate
    }
  }
  if (engine === 'stryker-net') {
    return findNewestTimestampedReport(path.join(baseDir, 'StrykerOutput'), 'reports/mutation-report.json', realRoot);
  }
  if (engine === 'pitest') {
    return (
      findNewestTimestampedReport(path.join(baseDir, 'target/pit-reports'), 'mutations.xml', realRoot) ??
      findNewestTimestampedReport(path.join(baseDir, 'build/reports/pitest'), 'mutations.xml', realRoot)
    );
  }
  return null;
}

function getDefaultCandidatesForEngine(engine: MutationEngineId, policy?: QualityPolicy): readonly string[] {
  if (engine === 'stryker-js') {
    return [policy?.mutation_testing?.report_path || 'reports/mutation/mutation.json'];
  }
  return MUTATION_ENGINE_REGISTRY.get(engine)!.defaultReportPaths;
}

export function resolveMutationEngineReportPath(
  engine: MutationEngineId,
  realRoot: string,
  stackRoot?: string,
  policy?: QualityPolicy
): string {
  assertValidMutationEngineId(engine);
  const effectiveStackRoot = stackRoot ? confineWorkspacePath(stackRoot, realRoot, { mustExist: true }) : realRoot;
  const inStack = findExistingReportInBase(engine, effectiveStackRoot, realRoot, policy);
  if (inStack) return inStack;
  if (effectiveStackRoot !== realRoot) {
    const inRoot = findExistingReportInBase(engine, realRoot, realRoot, policy);
    if (inRoot) return inRoot;
  }
  const fallbackRel = getDefaultCandidatesForEngine(engine, policy)[0]!;
  return confineWorkspacePath(path.join(effectiveStackRoot, fallbackRel), realRoot);
}

function readRawPathEnv(env: NodeJS.ProcessEnv = process.env): string {
  if (process.platform === 'win32') {
    return env.PATH ?? env.Path ?? '';
  }
  return env.PATH ?? '';
}

function isTrustedAbsolutePathEntry(entry: string, realRoot: string): string | null {
  if (!entry || entry === '.' || !path.isAbsolute(entry)) return null;
  try {
    const canonical = fs.realpathSync(entry);
    return isWithinRealRoot(canonical, realRoot) ? null : canonical;
  } catch {
    return isWithinRealRoot(path.resolve(entry), realRoot) ? null : entry;
  }
}

export function buildSafeMutationEnvironment(realRoot: string): NodeJS.ProcessEnv {
  const canonicalRoot = fs.realpathSync(realRoot);
  const nextEnv: NodeJS.ProcessEnv = { ...process.env };
  for (const key of DANGEROUS_ENV_VARS) {
    delete nextEnv[key];
  }
  for (const key of Object.keys(nextEnv)) {
    if (key.toLowerCase() === 'comspec' || key.toLowerCase() === 'path') {
      delete nextEnv[key];
    }
  }
  const rawPath = readRawPathEnv(process.env);
  const safeEntries: string[] = [];
  for (const rawEntry of rawPath.split(path.delimiter)) {
    const trusted = isTrustedAbsolutePathEntry(rawEntry.trim(), canonicalRoot);
    if (trusted) safeEntries.push(trusted);
  }
  nextEnv.PATH = safeEntries.join(path.delimiter);
  return nextEnv;
}

function resolveCandidateFileInDir(dir: string, binaryName: string): string {
  if (process.platform === 'win32') {
    const name = /\.exe$/i.test(binaryName) ? binaryName : `${binaryName}.exe`;
    return path.join(dir, name);
  }
  return path.join(dir, binaryName);
}

function resolveTrustedPathDir(rawDir: string, canonicalRoot: string): string | null {
  const dir = rawDir.trim();
  if (!dir || dir === '.' || !path.isAbsolute(dir)) return null;
  try {
    const canonicalDir = fs.realpathSync(dir);
    return isWithinRealRoot(canonicalDir, canonicalRoot) ? null : canonicalDir;
  } catch {
    return null;
  }
}

function verifyTrustedBinaryCandidate(
  canonicalDir: string,
  binaryName: string,
  canonicalRoot: string
): string | undefined {
  const candidate = resolveCandidateFileInDir(canonicalDir, binaryName);
  try {
    const canonicalBinary = fs.realpathSync(candidate);
    if (isWithinRealRoot(canonicalBinary, canonicalRoot)) return undefined;
    if (process.platform === 'win32' && !/\.exe$/i.test(canonicalBinary)) return undefined;
    if (!fs.statSync(canonicalBinary).isFile()) return undefined;
    if (process.platform !== 'win32') fs.accessSync(canonicalBinary, fs.constants.X_OK);
    return canonicalBinary;
  } catch {
    return undefined;
  }
}

export function resolveSafeMutationBinary(binaryName: string, realRoot: string): string | undefined {
  if (!binaryName || binaryName.includes('\0') || /[/\\]/.test(binaryName)) return undefined;
  const canonicalRoot = fs.realpathSync(realRoot);
  for (const rawDir of readRawPathEnv(process.env).split(path.delimiter)) {
    const canonicalDir = resolveTrustedPathDir(rawDir, canonicalRoot);
    if (!canonicalDir) continue;
    const found = verifyTrustedBinaryCandidate(canonicalDir, binaryName, canonicalRoot);
    if (found) return found;
  }
  return undefined;
}

function resolvePitestTool(effectiveCwd: string, realRoot: string): { binName: 'mvn' | 'gradle'; args: readonly string[]; binPath?: string } {
  const hasGradle =
    fs.existsSync(path.join(effectiveCwd, 'build.gradle')) ||
    fs.existsSync(path.join(effectiveCwd, 'build.gradle.kts'));
  const hasPom = fs.existsSync(path.join(effectiveCwd, 'pom.xml'));
  const binName = !hasPom && hasGradle ? 'gradle' : 'mvn';
  const args =
    binName === 'gradle'
      ? ['pitest']
      : ['test-compile', 'org.pitest:pitest-maven:mutationCoverage', '-DoutputFormats=XML'];
  return { binName, args, binPath: resolveSafeMutationBinary(binName, realRoot) };
}

function probeExternalBinary(
  binPath: string,
  probeArgs: readonly string[],
  effectiveCwd: string,
  realRoot: string,
  timeout: number
): { ok: boolean; error?: string } {
  const proc = spawnSync(binPath, [...probeArgs], {
    cwd: effectiveCwd,
    shell: false,
    windowsHide: true,
    timeout,
    maxBuffer: 64 * 1024,
    encoding: 'utf-8',
    env: buildSafeMutationEnvironment(realRoot),
  });
  if (!proc.error && proc.status === 0) return { ok: true };
  return { ok: false, error: proc.error?.message || (proc.stderr || `Exited with status ${String(proc.status)}`).trim() };
}

export function probeExternalBinaryAsync(
  binPath: string,
  probeArgs: readonly string[],
  effectiveCwd: string,
  realRoot: string,
  timeout: number
): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    const opts = { cwd: effectiveCwd, shell: false as const, windowsHide: true, timeout, maxBuffer: 64 * 1024, encoding: 'utf-8' as const, env: buildSafeMutationEnvironment(realRoot) };
    const child = execFile(binPath, [...probeArgs], opts, (err, _stdout, stderr) => {
      if ((err as { killed?: boolean } | null)?.killed && child?.pid && process.platform === 'win32') {
        spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore', shell: false });
      }
      if (!err) return resolve({ ok: true });
      const code = (err as { code?: unknown }).code;
      resolve({ ok: false, error: err.message || (stderr ? String(stderr) : `Exited with status ${String(code)}`).trim() });
    });
  });
}

function getProbeArgsForEngine(engine: MutationEngineId): readonly string[] {
  if (engine === 'stryker-net') return ['stryker', '--version'];
  if (engine === 'cargo-mutants') return ['mutants', '--version'];
  return ['--version'];
}

function resolveNonStrykerBinary(
  engine: MutationEngineId,
  spec: MutationEngineSpec,
  effectiveCwd: string,
  realRoot: string
): { binName: string; binPath?: string } {
  return engine === 'pitest'
    ? resolvePitestTool(effectiveCwd, realRoot)
    : { binName: spec.executable, binPath: resolveSafeMutationBinary(spec.executable, realRoot) };
}

function probeStrykerJsAvailability(
  effectiveCwd: string,
  realRoot: string,
  timeout: number,
  remediation: string
): MutationToolProbeResult {
  try {
    const entry = confineWorkspacePath(
      path.join(effectiveCwd, 'node_modules', '@stryker-mutator', 'core', 'bin', 'stryker'),
      realRoot,
      { mustExist: true }
    );
    const res = probeExternalBinary(process.execPath, [entry, '--version'], effectiveCwd, realRoot, timeout);
    return { engine: 'stryker-js', available: res.ok, executablePath: process.execPath, remediation, error: res.error };
  } catch (err) {
    return { engine: 'stryker-js', available: false, remediation, error: (err as Error).message };
  }
}

function probeNonStrykerEngine(
  engine: MutationEngineId,
  spec: MutationEngineSpec,
  effectiveCwd: string,
  realRoot: string,
  timeout: number
): MutationToolProbeResult {
  const { binName, binPath } = resolveNonStrykerBinary(engine, spec, effectiveCwd, realRoot);
  if (!binPath) {
    return { engine, available: false, remediation: spec.installRemediation, error: `AISDLC007: ${engine} binary "${binName}" not found on trusted PATH` };
  }
  const res = probeExternalBinary(binPath, getProbeArgsForEngine(engine), effectiveCwd, realRoot, timeout);
  return { engine, available: res.ok, executablePath: res.ok ? binPath : undefined, remediation: spec.installRemediation, error: res.error };
}

export function probeMutationEngineAvailability(
  engine: MutationEngineId,
  rootDir: string,
  options: { timeout?: number; stackRoot?: string } = {}
): MutationToolProbeResult {
  const validEngine = assertValidMutationEngineId(engine);
  const spec = MUTATION_ENGINE_REGISTRY.get(validEngine)!;
  const realRoot = fs.realpathSync(rootDir);
  const effectiveCwd = options.stackRoot ? confineWorkspacePath(options.stackRoot, realRoot, { mustExist: true }) : realRoot;
  const timeout = options.timeout ?? 10000;
  if (validEngine === 'stryker-js') {
    return probeStrykerJsAvailability(effectiveCwd, realRoot, timeout, spec.installRemediation);
  }
  return probeNonStrykerEngine(validEngine, spec, effectiveCwd, realRoot, timeout);
}

export async function probeMutationEngineAvailabilityAsync(
  engine: MutationEngineId,
  rootDir: string,
  options: { timeout?: number; stackRoot?: string } = {}
): Promise<MutationToolProbeResult> {
  const validEngine = assertValidMutationEngineId(engine);
  const spec = MUTATION_ENGINE_REGISTRY.get(validEngine)!;
  const realRoot = fs.realpathSync(rootDir);
  const effectiveCwd = options.stackRoot ? confineWorkspacePath(options.stackRoot, realRoot, { mustExist: true }) : realRoot;
  const timeout = options.timeout ?? 10000;
  if (validEngine === 'stryker-js') {
    const entry = confineWorkspacePath(path.join(effectiveCwd, 'node_modules', '@stryker-mutator', 'core', 'bin', 'stryker'), realRoot, { mustExist: true });
    const res = await probeExternalBinaryAsync(process.execPath, [entry, '--version'], effectiveCwd, realRoot, timeout);
    return { engine: 'stryker-js', available: res.ok, executablePath: process.execPath, remediation: spec.installRemediation, error: res.error };
  }
  const { binName, binPath } = resolveNonStrykerBinary(validEngine, spec, effectiveCwd, realRoot);
  if (!binPath) return { engine: validEngine, available: false, remediation: spec.installRemediation, error: `AISDLC007: ${validEngine} binary "${binName}" not found on trusted PATH` };
  const res = await probeExternalBinaryAsync(binPath, getProbeArgsForEngine(validEngine), effectiveCwd, realRoot, timeout);
  return { engine: validEngine, available: res.ok, executablePath: res.ok ? binPath : undefined, remediation: spec.installRemediation, error: res.error };
}

function resolveStrykerSpawnArgs(effectiveCwd: string, realRoot: string, options: MutationGateOptions): { bin: string; args: string[] } {
  const entry = confineWorkspacePath(
    path.join(effectiveCwd, 'node_modules', '@stryker-mutator', 'core', 'bin', 'stryker'),
    realRoot,
    { mustExist: true }
  );
  const config = confineWorkspacePath(options.configPath || path.join(effectiveCwd, 'stryker.config.mjs'), realRoot, {
    mustExist: true,
  });
  const args = [entry, 'run', config];
  if (options.mutate !== undefined) args.push('--mutate', options.mutate);
  if (options.incremental) args.push('--incremental');
  return { bin: process.execPath, args };
}

function captureMutmutResultsReport(
  binPath: string,
  effectiveCwd: string,
  realRoot: string
): string | null {
  const proc = spawnSync(binPath, ['results'], {
    cwd: effectiveCwd,
    shell: false,
    windowsHide: true,
    encoding: 'utf-8',
    env: buildSafeMutationEnvironment(realRoot),
  });
  if (proc.error || proc.status !== 0 || !proc.stdout) return null;
  const summary = parseMutmutReport(proc.stdout);
  const outPath = confineWorkspacePath(path.join(effectiveCwd, 'reports', 'mutation', 'mutmut.json'), realRoot);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(summary, null, 2) + '\n', 'utf-8');
  return outPath;
}

function resolveStandardRunnerCommand(
  engine: MutationEngineId,
  spec: MutationEngineSpec,
  effectiveCwd: string,
  realRoot: string
): { bin: string; args: string[]; acceptableExitCodes: readonly number[] } {
  const binPath = resolveSafeMutationBinary(spec.executable, realRoot);
  if (!binPath) {
    throw new Error(`AISDLC007: Missing ${engine} tool "${spec.executable}" on trusted PATH. ${spec.installRemediation}`);
  }
  if (engine === 'gremlins') {
    fs.mkdirSync(confineWorkspacePath(path.join(effectiveCwd, 'reports', 'mutation'), realRoot), { recursive: true });
  }
  return { bin: binPath, args: [...spec.staticArgs], acceptableExitCodes: spec.acceptableExitCodes };
}

function resolveRunnerCommand(
  engine: MutationEngineId,
  effectiveCwd: string,
  realRoot: string,
  options: MutationGateOptions
): { bin: string; args: string[]; acceptableExitCodes: readonly number[] } {
  const spec = MUTATION_ENGINE_REGISTRY.get(engine)!;
  if (engine === 'stryker-js') {
    return { ...resolveStrykerSpawnArgs(effectiveCwd, realRoot, options), acceptableExitCodes: spec.acceptableExitCodes };
  }
  if (engine === 'pitest') {
    const pit = resolvePitestTool(effectiveCwd, realRoot);
    if (!pit.binPath) {
      throw new Error(`AISDLC007: Missing ${engine} tool "${pit.binName}" on trusted PATH. ${spec.installRemediation}`);
    }
    return { bin: pit.binPath, args: [...pit.args], acceptableExitCodes: spec.acceptableExitCodes };
  }
  return resolveStandardRunnerCommand(engine, spec, effectiveCwd, realRoot);
}

function isReportFreshSince(reportPath: string, runStartedAtMs: number): boolean {
  return fs.existsSync(reportPath) && fs.statSync(reportPath).mtimeMs >= runStartedAtMs - 1000;
}

function resolveFreshMutationReport(
  engine: MutationEngineId,
  bin: string,
  effectiveCwd: string,
  canonicalRoot: string,
  runStartedAtMs: number
): { ok: true; reportPath: string } | { ok: false; reportPath: string } {
  let resolvedReport = resolveMutationEngineReportPath(engine, canonicalRoot, effectiveCwd);
  if (engine === 'mutmut' && !isReportFreshSince(resolvedReport, runStartedAtMs)) {
    resolvedReport = captureMutmutResultsReport(bin, effectiveCwd, canonicalRoot) ?? resolvedReport;
  }
  return isReportFreshSince(resolvedReport, runStartedAtMs)
    ? { ok: true, reportPath: resolvedReport }
    : { ok: false, reportPath: resolvedReport };
}

function executeRunnerSubprocess(
  engine: MutationEngineId,
  cmd: { bin: string; args: string[]; acceptableExitCodes: readonly number[] },
  effectiveCwd: string,
  canonicalRoot: string
): { ok: true; status: number } | { ok: false; status: number; error: string } {
  const proc = spawnSync(cmd.bin, cmd.args, {
    cwd: effectiveCwd,
    shell: false,
    windowsHide: true,
    encoding: 'utf-8',
    maxBuffer: 50 * 1024 * 1024,
    env: buildSafeMutationEnvironment(canonicalRoot),
  });
  if (!proc.error && proc.status !== null && cmd.acceptableExitCodes.includes(proc.status)) {
    return { ok: true, status: proc.status };
  }
  const msg = proc.error?.message || (proc.stderr || `${engine} exited with status ${String(proc.status)}`).trim();
  return { ok: false, status: proc.status ?? 1, error: `AISDLC007: ${msg}` };
}

function executeAndVerifyEngineRun(
  validEngine: MutationEngineId,
  effectiveCwd: string,
  canonicalRoot: string,
  options: MutationGateOptions,
  defaultReport: string
): MutationRunResult {
  const cmd = resolveRunnerCommand(validEngine, effectiveCwd, canonicalRoot, options);
  const runStartedAtMs = Date.now();
  const execRes = executeRunnerSubprocess(validEngine, cmd, effectiveCwd, canonicalRoot);
  if (!execRes.ok) {
    return { success: false, reportPath: defaultReport, exitCode: execRes.status, error: execRes.error };
  }
  const fresh = resolveFreshMutationReport(validEngine, cmd.bin, effectiveCwd, canonicalRoot, runStartedAtMs);
  if (!fresh.ok) {
    return { success: false, reportPath: fresh.reportPath, exitCode: execRes.status, error: `AISDLC007: ${validEngine} did not produce a fresh report at ${fresh.reportPath}` };
  }
  return { success: true, reportPath: fresh.reportPath, exitCode: execRes.status };
}

export function runMutationEngine(
  engine: MutationEngineId,
  realRoot: string,
  options: MutationGateOptions = {},
  stackRoot?: string
): MutationRunResult {
  const validEngine = assertValidMutationEngineId(engine);
  const canonicalRoot = fs.realpathSync(realRoot);
  const effectiveCwd = stackRoot ? confineWorkspacePath(stackRoot, canonicalRoot, { mustExist: true }) : canonicalRoot;
  const defaultReport = resolveMutationEngineReportPath(validEngine, canonicalRoot, effectiveCwd);
  try {
    return executeAndVerifyEngineRun(validEngine, effectiveCwd, canonicalRoot, options, defaultReport);
  } catch (err) {
    return { success: false, reportPath: defaultReport, exitCode: 1, error: (err as Error).message };
  }
}
