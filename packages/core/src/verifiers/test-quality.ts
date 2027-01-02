/**
 * AI-SDLC: Gate 16 — Polyglot AST Anti-Vacuous Test Quality Verifier
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION,
 *        SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS,
 *        TSK-099-01
 *
 * Pure static analysis: confined discovery, ts-morph AST for TS/JS, linear scanners for the rest.
 * Test files are never executed, imported or evaluated.
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { Node, Project, SyntaxKind } from 'ts-morph';
import type { CallExpression, SourceFile } from 'ts-morph';
import type {
  TestQualityLanguage,
  TestQualityVerificationOptions,
  TestQualityVerificationResult,
  TestQualityViolation,
  TestQualityViolationCode,
} from '../types/index.js';
import { assertAllAncestorConfinedFile } from './architecture-verification.js';
import { POLYGLOT_EXCLUDED_DIRS } from './polyglot-registry.js';
import { compileTestPatterns } from './test-discovery.js';
import type { CompiledTestMatcher } from './test-discovery.js';
import { analyzePolyglotTestSource, isTruthy } from './test-quality-polyglot.js';
import type { PolyglotAnalysis, PolyglotLanguage, TestQualityFinding } from './test-quality-polyglot.js';
import { chainNames, findTautologyLine, foldTsLiteral } from './test-quality-ts-ast.js';
import type { LocalFnNode } from './test-quality-ts-ast.js';
import {
  collectAllLocalFunctions,
  collectAssertingHelpers,
  collectFrameworkImportNames,
  collectLocalVarInitializers,
  collectModuleLiteralBindings,
  collectModuleMockNames,
  containsAssertion,
  findRecursiveHelperDefect,
  findSwallowedCatchLine,
  hasNoSutCoupling,
  nodeHasSutReference,
} from './test-quality-ts-helpers.js';
import type { TsAnalysisContext } from './test-quality-ts-helpers.js';

export * from './test-quality-ts-ast.js';
export * from './test-quality-ts-helpers.js';

export interface ConfinedTestFile {
  relPath: string;
  fullPath: string;
  language: TestQualityLanguage;
}

export interface TestDiscoveryResult {
  files: ConfinedTestFile[];
  violations: TestQualityViolation[];
}

export interface TsTestCase {
  name: string;
  line: number;
  fn: LocalFnNode;
  tableExpr?: Node;
}

interface DiscoveryState {
  rootDir: string;
  realRoot: string;
  matcher: CompiledTestMatcher;
  files: ConfinedTestFile[];
  violations: TestQualityViolation[];
}

export const MAX_TEST_QUALITY_FILE_BYTES = 2 * 1024 * 1024;
const MAX_TEST_NAME_LENGTH = 80;
const ANONYMOUS_TEST_NAME = '<anonymous>';
const REDACTED = '[REDACTED]';

export const EXCLUDED_TEST_DIRS: ReadonlySet<string> = new Set([
  ...POLYGLOT_EXCLUDED_DIRS,
  '.aisdlc',
  'site',
  'docs',
]);

export const EXTRA_TEST_QUALITY_PATTERNS: readonly string[] = [
  '**/*.spec.mjs',
  '**/*.test.mjs',
  '**/*.spec.cjs',
  '**/*.test.cjs',
  '**/*.e2e.ts',
  '**/*.e2e.tsx',
  '**/*.e2e.js',
  '**/*.e2e.jsx',
  '**/*.e2e.mjs',
  '**/*.e2e.cjs',
];

export const TEST_QUALITY_MESSAGES: Readonly<Record<TestQualityViolationCode, string>> = {
  TAUTOLOGICAL_ASSERTION: 'Assertion always passes: it compares constant or identical values and cannot detect regressions.',
  ASSERTIONLESS_TEST: 'Test executes code but contains no genuine assertion or failure primitive.',
  SWALLOWED_EXCEPTION: 'Exception is caught and silently swallowed inside the test, hiding failures.',
  TRIVIAL_EMPTY_TEST: 'Test body is empty and verifies nothing.',
  NO_SUT_COUPLING_TEST: 'Test assertions only evaluate local literals and never touch the system under test.',
  FILE_SIZE_LIMIT_EXCEEDED: 'Test file exceeds the 2 MiB static analysis size limit.',
  UNSAFE_TEST_PATH: 'Test path failed confinement checks (symbolic link or path escape) and was not analyzed.',
};

const EXTENSION_LANGUAGES: Readonly<Record<string, TestQualityLanguage>> = {
  '.ts': 'typescript', '.tsx': 'typescript',
  '.js': 'javascript', '.jsx': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript',
  '.py': 'python', '.go': 'go', '.rs': 'rust', '.cs': 'csharp', '.java': 'java',
};

const TEST_ROOTS = new Set(['it', 'test', 'specify']);
const TEST_MODIFIERS = new Set([
  'only', 'concurrent', 'sequential', 'each', 'for', 'fails', 'skipIf', 'runIf', 'extend',
]);

// ---------------------------------------------------------------------------
// Privacy-minimized diagnostics
// ---------------------------------------------------------------------------

export function sanitizeTestName(raw: string): string {
  const cleaned = String(raw ?? '')
    .slice(0, 400)
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, REDACTED)
    .replace(/\b(?:Bearer|Basic|Token)\s+\S+/gi, REDACTED)
    .replace(/\b(?:sk|pk|ghp|gho|ghu|ghs|ghr|glpat|xox[baprs]|AKIA)[A-Za-z0-9_-]{12,}\b/g, REDACTED)
    .replace(/\b(?=[A-Za-z0-9_-]{24,}\b)(?=[A-Za-z0-9_-]*[A-Za-z])(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]+\b/g, REDACTED)
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length === 0 ? ANONYMOUS_TEST_NAME : cleaned.slice(0, MAX_TEST_NAME_LENGTH);
}

export function languageForPath(relPath: string): TestQualityLanguage | null {
  return EXTENSION_LANGUAGES[path.extname(relPath).toLowerCase()] ?? null;
}

export function buildTestQualityViolation(
  code: TestQualityViolationCode,
  file: string,
  line: number,
  testName: string,
  language: TestQualityLanguage
): TestQualityViolation {
  return { code, file, line, testName: sanitizeTestName(testName), language, message: TEST_QUALITY_MESSAGES[code] };
}

export function compareViolations(a: TestQualityViolation, b: TestQualityViolation): number {
  if (a.file !== b.file) return a.file < b.file ? -1 : 1;
  return a.line - b.line || a.code.localeCompare(b.code);
}

// ---------------------------------------------------------------------------
// Confined discovery
// ---------------------------------------------------------------------------

export function toPosixRelative(rootDir: string, fullPath: string): string {
  return path.relative(rootDir, fullPath).replace(/\\/g, '/');
}

export function normalizeComparePath(p: string): string {
  const posix = p.replace(/\\/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? posix.toLowerCase() : posix;
}

export function safeRealpath(target: string): string | null {
  try {
    return normalizeComparePath(fs.realpathSync(target));
  } catch {
    return null;
  }
}

export function readSortedEntries(dir: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function safeFileSize(fullPath: string): number | null {
  try {
    return fs.statSync(fullPath).size;
  } catch {
    return null;
  }
}

export function registerCandidateFile(
  state: Pick<DiscoveryState, 'rootDir' | 'matcher' | 'files' | 'violations'>,
  rel: string,
  full: string
): void {
  const language = languageForPath(rel);
  if (!language || !state.matcher.matches(rel)) return;
  if (!assertAllAncestorConfinedFile(state.rootDir, rel).ok) {
    state.violations.push(buildTestQualityViolation('UNSAFE_TEST_PATH', rel, 1, '<file>', language));
    return;
  }
  const size = safeFileSize(full);
  if (size === null) {
    state.violations.push(buildTestQualityViolation('UNSAFE_TEST_PATH', rel, 1, '<file>', language));
  } else if (size > MAX_TEST_QUALITY_FILE_BYTES) {
    state.violations.push(buildTestQualityViolation('FILE_SIZE_LIMIT_EXCEEDED', rel, 1, '<file>', language));
  } else {
    state.files.push({ relPath: rel, fullPath: full, language });
  }
}

export function isUnsafeSymlinkEntry(
  state: Pick<DiscoveryState, 'rootDir' | 'matcher'> & { realRoot?: string },
  rel: string,
  full: string
): boolean {
  const realTarget = safeRealpath(full);
  if (!realTarget) return state.matcher.matches(rel);
  const realRoot = state.realRoot ?? safeRealpath(state.rootDir) ?? normalizeComparePath(state.rootDir);
  const confined = realTarget === realRoot || realTarget.startsWith(`${realRoot}/`);
  if (!confined) return true;
  return state.matcher.matches(rel);
}

export function walkTestDirectory(
  state: Pick<DiscoveryState, 'rootDir' | 'matcher' | 'files' | 'violations'> & { realRoot?: string },
  dir: string
): void {
  for (const entry of readSortedEntries(dir)) {
    if (EXCLUDED_TEST_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = toPosixRelative(state.rootDir, full);
    if (entry.isSymbolicLink()) {
      if (isUnsafeSymlinkEntry(state, rel, full)) {
        const language = languageForPath(rel) ?? 'typescript';
        state.violations.push(buildTestQualityViolation('UNSAFE_TEST_PATH', rel, 1, '<file>', language));
      }
    } else if (entry.isDirectory()) {
      walkTestDirectory(state, full);
    } else if (entry.isFile()) {
      registerCandidateFile(state, rel, full);
    }
  }
}

export function discoverConfinedTestFiles(rootDir: string): TestDiscoveryResult {
  const resolved = path.resolve(rootDir);
  const state: DiscoveryState = {
    rootDir: resolved,
    realRoot: safeRealpath(resolved) ?? normalizeComparePath(resolved),
    matcher: compileTestPatterns(EXTRA_TEST_QUALITY_PATTERNS, false),
    files: [],
    violations: [],
  };
  walkTestDirectory(state, state.rootDir);
  return { files: state.files, violations: state.violations };
}

// ---------------------------------------------------------------------------
// ts-morph AST test case discovery & orchestration (POB-08, POB-09)
// ---------------------------------------------------------------------------

let sharedTestProject: Project | null = null;

export function getTestQualityProject(): Project {
  if (!sharedTestProject) {
    sharedTestProject = new Project({
      useInMemoryFileSystem: true,
      skipAddingFilesFromTsConfig: true,
      skipFileDependencyResolution: true,
      compilerOptions: { allowJs: true, jsx: 1 },
    });
  }
  return sharedTestProject;
}

export function isExtendedTestInitializer(init: Node | undefined, roots: ReadonlySet<string>): boolean {
  if (!init || !Node.isCallExpression(init)) return false;
  const names = chainNames(init.getExpression());
  return Boolean(names && names.length >= 2 && roots.has(names[0]) && names.includes('extend'));
}

export function collectExtendedTestNames(sf: SourceFile): Set<string> {
  const roots = new Set<string>(TEST_ROOTS);
  const extended = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const decl of sf.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
      if (!Node.isIdentifier(decl.getNameNode())) continue;
      const name = decl.getName();
      if (!extended.has(name) && isExtendedTestInitializer(decl.getInitializer(), roots)) {
        extended.add(name);
        roots.add(name);
        changed = true;
      }
    }
  }
  return extended;
}

export function isTestChain(
  names: readonly string[] | null,
  extraRoots: ReadonlySet<string> = new Set()
): boolean {
  if (!names || (!TEST_ROOTS.has(names[0]) && !extraRoots.has(names[0]))) return false;
  return names.slice(1).every((n) => TEST_MODIFIERS.has(n));
}

export function isEnclosingTestParam(call: CallExpression, receiver: string): boolean {
  for (let cur = call.getParent(); cur; cur = cur.getParent()) {
    if (Node.isArrowFunction(cur) || Node.isFunctionExpression(cur)) {
      if (cur.getParameters().some((p) => p.getName() === receiver)) return true;
    }
  }
  return false;
}

export function isSubtestChain(call: CallExpression, names: readonly string[] | null): boolean {
  if (!names || names.length < 2 || names[1] !== 'test') return false;
  if (!names.slice(2).every((n) => TEST_MODIFIERS.has(n))) return false;
  return isEnclosingTestParam(call, names[0]);
}

export function isConditionalSkipCall(call: CallExpression): boolean {
  let expr: Node = call.getExpression();
  while (Node.isCallExpression(expr)) {
    const callee = expr.getExpression();
    if (Node.isPropertyAccessExpression(callee)) {
      const mod = callee.getName();
      const arg = expr.getArguments()[0];
      const folded = arg ? foldTsLiteral(arg, new Map()) : null;
      if (mod === 'skipIf' && folded && isTruthy(folded.value)) return true;
      if (mod === 'runIf' && folded && !isTruthy(folded.value)) return true;
    }
    expr = callee;
  }
  return false;
}

export function readTestName(call: CallExpression): string {
  const first = call.getArguments()[0];
  const literal = first && (Node.isStringLiteral(first) || Node.isNoSubstitutionTemplateLiteral(first));
  return literal ? first.getLiteralText() : '';
}

export function resolveTestCallback(
  call: CallExpression,
  localFns: ReadonlyMap<string, LocalFnNode>
): LocalFnNode | null {
  const args = call.getArguments();
  const inline = args.find((a) => Node.isArrowFunction(a) || Node.isFunctionExpression(a));
  if (inline && (Node.isArrowFunction(inline) || Node.isFunctionExpression(inline))) return inline;
  for (let i = 1; i < args.length; i += 1) {
    const arg = args[i];
    if (Node.isIdentifier(arg)) {
      const fn = localFns.get(arg.getText());
      if (fn) return fn;
    }
  }
  return null;
}

export function extractTableExpr(call: CallExpression): Node | undefined {
  const expr = call.getExpression();
  if (!Node.isCallExpression(expr)) return undefined;
  const callee = expr.getExpression();
  if (!Node.isPropertyAccessExpression(callee)) return undefined;
  const mod = callee.getName();
  return mod === 'each' || mod === 'for' ? expr.getArguments()[0] : undefined;
}

export function toTsTestCase(
  call: CallExpression,
  localFns: ReadonlyMap<string, LocalFnNode> = new Map(),
  extraRoots: ReadonlySet<string> = new Set()
): TsTestCase | null {
  const parent = call.getParent();
  if (parent && Node.isCallExpression(parent) && parent.getExpression() === call) return null;
  const names = chainNames(call.getExpression());
  if (!isTestChain(names, extraRoots) && !isSubtestChain(call, names)) return null;
  if (isConditionalSkipCall(call)) return null;
  const fn = resolveTestCallback(call, localFns);
  if (!fn) return null;
  return { name: readTestName(call), line: call.getStartLineNumber(), fn, tableExpr: extractTableExpr(call) };
}

export function collectTestCases(
  sf: SourceFile,
  localFns: ReadonlyMap<string, LocalFnNode> = collectAllLocalFunctions(sf),
  extraRoots: ReadonlySet<string> = collectExtendedTestNames(sf)
): TsTestCase[] {
  const cases: TsTestCase[] = [];
  for (const call of sf.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    const tc = toTsTestCase(call, localFns, extraRoots);
    if (tc) cases.push(tc);
  }
  return cases;
}

export function hasSubtestInvocation(fn: LocalFnNode): boolean {
  const paramNames = new Set(fn.getParameters().map((p) => p.getName()));
  if (paramNames.size === 0) return false;
  return fn.getDescendantsOfKind(SyntaxKind.CallExpression).some((c) => {
    const names = chainNames(c.getExpression());
    return Boolean(names && names.length >= 2 && paramNames.has(names[0]) && names[1] === 'test');
  });
}

export function findEmptySuiteLine(sf: SourceFile): number {
  for (const call of sf.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    const names = chainNames(call.getExpression());
    if (names && (names[0] === 'describe' || TEST_ROOTS.has(names[0]))) return call.getStartLineNumber();
  }
  return 1;
}

export function checkTestCaseAssertions(
  tc: TsTestCase,
  ctx: TsAnalysisContext,
  localFns: ReadonlyMap<string, LocalFnNode>,
  moduleMocks: ReadonlySet<string>
): [TestQualityViolationCode, number | null] {
  const hasAssert = containsAssertion(tc.fn, ctx.helpers, ctx.frameworkNames) || hasSubtestInvocation(tc.fn);
  if (!hasAssert) return ['ASSERTIONLESS_TEST', tc.line];
  const localVarInits = ctx.localVarInits ?? new Map<string, Node>();
  const coupledByTable =
    tc.tableExpr !== undefined &&
    nodeHasSutReference(tc.tableExpr, ctx.frameworkNames, localFns, localVarInits, moduleMocks);
  if (!coupledByTable && hasNoSutCoupling(tc.fn, ctx.frameworkNames, localFns, moduleMocks, new Set(), localVarInits)) {
    return ['NO_SUT_COUPLING_TEST', tc.line];
  }
  return ['ASSERTIONLESS_TEST', null];
}

export function analyzeTestCase(tc: TsTestCase, ctx: TsAnalysisContext): TestQualityFinding[] {
  const body = tc.fn.getBody();
  if (body && Node.isBlock(body) && body.getStatements().length === 0) {
    return [{ code: 'TRIVIAL_EMPTY_TEST', line: tc.line, testName: tc.name }];
  }
  const localFns = ctx.localFns ?? new Map<string, LocalFnNode>();
  const moduleMocks = ctx.moduleMocks ?? new Set<string>();
  const moduleBindings = ctx.moduleBindings ?? new Map();
  const checks: Array<[TestQualityViolationCode, number | null]> = [
    ['SWALLOWED_EXCEPTION', findSwallowedCatchLine(tc.fn, ctx.helpers) ?? findRecursiveHelperDefect(tc.fn, localFns, ctx.helpers, 'swallow')],
    ['TAUTOLOGICAL_ASSERTION', findTautologyLine(tc.fn, moduleBindings) ?? findRecursiveHelperDefect(tc.fn, localFns, ctx.helpers, 'tautology', new Set(), moduleBindings)],
    checkTestCaseAssertions(tc, ctx, localFns, moduleMocks),
  ];
  return checks.flatMap(([code, line]) => (line === null ? [] : [{ code, line, testName: tc.name }]));
}

export function analyzeTestSourceFile(sf: SourceFile): PolyglotAnalysis {
  const frameworkNames = collectFrameworkImportNames(sf);
  const extendedTests = collectExtendedTestNames(sf);
  for (const name of extendedTests) frameworkNames.add(name);
  const localFns = collectAllLocalFunctions(sf);
  const ctx: TsAnalysisContext = {
    helpers: collectAssertingHelpers(sf, frameworkNames),
    frameworkNames,
    localFns,
    localVarInits: collectLocalVarInitializers(sf),
    moduleBindings: collectModuleLiteralBindings(sf),
    moduleMocks: collectModuleMockNames(sf),
  };
  const cases = collectTestCases(sf, localFns, extendedTests);
  if (cases.length === 0) {
    return {
      testsAnalyzed: 0,
      findings: [{ code: 'TRIVIAL_EMPTY_TEST', line: findEmptySuiteLine(sf), testName: '<suite>' }],
    };
  }
  return { testsAnalyzed: cases.length, findings: cases.flatMap((tc) => analyzeTestCase(tc, ctx)) };
}

export function analyzeTsJsTestSource(content: string, extension = '.ts'): PolyglotAnalysis {
  const project = getTestQualityProject();
  const sf = project.createSourceFile(`/tq-analyzed${extension}`, content, { overwrite: true });
  try {
    return analyzeTestSourceFile(sf);
  } finally {
    project.removeSourceFile(sf);
  }
}

// ---------------------------------------------------------------------------
// Orchestration
// ---------------------------------------------------------------------------

export function isTsJsLanguage(language: TestQualityLanguage): boolean {
  return language === 'typescript' || language === 'javascript';
}

export function analyzeContentByLanguage(file: ConfinedTestFile, content: string): PolyglotAnalysis {
  if (isTsJsLanguage(file.language)) return analyzeTsJsTestSource(content, path.extname(file.relPath));
  return analyzePolyglotTestSource(content, file.language as PolyglotLanguage);
}

export function analyzeDiscoveredFile(file: ConfinedTestFile): { testsAnalyzed: number; violations: TestQualityViolation[] } {
  let content: string;
  try {
    content = fs.readFileSync(file.fullPath, 'utf8');
  } catch {
    return {
      testsAnalyzed: 0,
      violations: [buildTestQualityViolation('UNSAFE_TEST_PATH', file.relPath, 1, '<file>', file.language)],
    };
  }
  const analysis = analyzeContentByLanguage(file, content);
  const violations = analysis.findings.map((f) =>
    buildTestQualityViolation(f.code, file.relPath, f.line, f.testName, file.language)
  );
  return { testsAnalyzed: analysis.testsAnalyzed, violations };
}

export function verifyTestQuality(options: TestQualityVerificationOptions): TestQualityVerificationResult {
  const discovery = discoverConfinedTestFiles(options.rootDir);
  const violations = [...discovery.violations];
  let testsAnalyzed = 0;
  for (const file of discovery.files) {
    const result = analyzeDiscoveredFile(file);
    testsAnalyzed += result.testsAnalyzed;
    violations.push(...result.violations);
  }
  violations.sort(compareViolations);
  return {
    success: violations.length === 0,
    filesScanned: discovery.files.length,
    testsAnalyzed,
    violationsCount: violations.length,
    violations,
  };
}
