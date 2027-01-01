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
import type { ArrowFunction, CallExpression, FunctionExpression, SourceFile } from 'ts-morph';
import type {
  TestQualityLanguage,
  TestQualityVerificationOptions,
  TestQualityVerificationResult,
  TestQualityViolation,
  TestQualityViolationCode,
} from '../types/index.js';
import { assertAllAncestorConfinedFile } from './architecture-verification.js';
import { compileTestPatterns } from './test-discovery.js';
import type { CompiledTestMatcher } from './test-discovery.js';
import {
  analyzePolyglotTestSource,
  evaluateBinaryLiteral,
  isTruthy,
} from './test-quality-polyglot.js';
import type { FoldedLiteral, PolyglotAnalysis, PolyglotLanguage, TestQualityFinding } from './test-quality-polyglot.js';

export type TestFunction = ArrowFunction | FunctionExpression;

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
  fn: TestFunction;
}

export interface TsAnalysisContext {
  helpers: ReadonlySet<string>;
  frameworkNames: ReadonlySet<string>;
}

interface DiscoveryState {
  rootDir: string;
  matcher: CompiledTestMatcher;
  files: ConfinedTestFile[];
  violations: TestQualityViolation[];
}

export const MAX_TEST_QUALITY_FILE_BYTES = 2 * 1024 * 1024;
const MAX_TEST_NAME_LENGTH = 80;
const ANONYMOUS_TEST_NAME = '<anonymous>';
const REDACTED = '[REDACTED]';

export const EXCLUDED_TEST_DIRS: ReadonlySet<string> = new Set([
  '.git', 'node_modules', '.aisdlc', 'dist', 'build', 'coverage', 'target', '.venv', 'venv', 'bin', 'obj',
  'site', 'docs', '__pycache__', '.pytest_cache',
]);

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

const TEST_ROOTS = new Set(['it', 'test']);
const TEST_MODIFIERS = new Set(['only', 'concurrent', 'sequential', 'each', 'fails']);
const ASSERT_ROOTS = new Set([
  'expect', 'assert', 'expectTypeOf', 'assertType', 'fail', 'expectError', 'expectAsync',
  'executeBddFeature', 'runBddScenario',
]);
const ASSERT_METHODS = new Set(['toThrow', 'toThrowError', 'assert', 'fail', 'expect']);
const FRAMEWORK_GLOBALS = new Set([
  'expect', 'assert', 'it', 'test', 'describe', 'vi', 'jest', 'beforeEach', 'afterEach', 'beforeAll',
  'afterAll', 'undefined', 'NaN', 'Infinity', 'fail', 'should',
]);
const FRAMEWORK_MODULES = new Set([
  'vitest', 'jest', '@jest/globals', 'node:test', 'node:assert', 'node:assert/strict', 'assert',
  'assert/strict', 'chai', 'mocha',
]);
const EXPECT_UNARY_VERDICTS: Readonly<Partial<Record<string, (v: unknown) => boolean>>> = {
  toBeTruthy: (v) => isTruthy(v),
  toBeFalsy: (v) => !isTruthy(v),
  toBeNull: (v) => v === null,
  toBeUndefined: (v) => v === undefined,
  toBeDefined: (v) => v !== undefined,
};
const EXPECT_EQUALITY_MATCHERS = new Set(['toBe', 'toEqual', 'toStrictEqual']);
const NODE_ASSERT_KINDS: Readonly<Partial<Record<string, 'true' | 'false' | 'eq'>>> = {
  ok: 'true', isTrue: 'true', true: 'true', isFalse: 'false',
  equal: 'eq', strictEqual: 'eq', deepEqual: 'eq', deepStrictEqual: 'eq', equals: 'eq', strict: 'eq', eql: 'eq',
};
const ASSIGNMENT_OPERATOR_RE = /^(?:=|[-+*/%&|^]=|\*\*=|<<=|>>>?=|&&=|\|\|=|\?\?=)$/;
const PLAIN_REFERENCE_RE = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/;

// ---------------------------------------------------------------------------
// Privacy-minimized diagnostics
// ---------------------------------------------------------------------------

export function sanitizeTestName(raw: string): string {
  const cleaned = String(raw ?? '')
    .slice(0, 400)
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, REDACTED)
    .replace(/\b(?:Bearer|Basic|Token)\s+\S+/gi, REDACTED)
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, REDACTED)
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

export function readSortedEntries(dir: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export function registerCandidateFile(state: DiscoveryState, rel: string, full: string): void {
  const language = languageForPath(rel);
  if (!language || !state.matcher.matches(rel)) return;
  if (!assertAllAncestorConfinedFile(state.rootDir, rel).ok) {
    state.violations.push(buildTestQualityViolation('UNSAFE_TEST_PATH', rel, 1, '<file>', language));
  } else if (fs.statSync(full).size > MAX_TEST_QUALITY_FILE_BYTES) {
    state.violations.push(buildTestQualityViolation('FILE_SIZE_LIMIT_EXCEEDED', rel, 1, '<file>', language));
  } else {
    state.files.push({ relPath: rel, fullPath: full, language });
  }
}

export function walkTestDirectory(state: DiscoveryState, dir: string): void {
  for (const entry of readSortedEntries(dir)) {
    if (EXCLUDED_TEST_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = toPosixRelative(state.rootDir, full);
    if (entry.isSymbolicLink()) {
      const language = languageForPath(rel) ?? 'typescript';
      state.violations.push(buildTestQualityViolation('UNSAFE_TEST_PATH', rel, 1, '<file>', language));
    } else if (entry.isDirectory()) {
      walkTestDirectory(state, full);
    } else if (entry.isFile()) {
      registerCandidateFile(state, rel, full);
    }
  }
}

export function discoverConfinedTestFiles(rootDir: string): TestDiscoveryResult {
  const state: DiscoveryState = {
    rootDir: path.resolve(rootDir),
    matcher: compileTestPatterns(undefined, false),
    files: [],
    violations: [],
  };
  walkTestDirectory(state, state.rootDir);
  return { files: state.files, violations: state.violations };
}

// ---------------------------------------------------------------------------
// ts-morph AST analyzer (TS / JS)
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

export function chainNames(node: Node): string[] | null {
  if (Node.isIdentifier(node)) return [node.getText()];
  if (Node.isCallExpression(node)) return chainNames(node.getExpression());
  if (!Node.isPropertyAccessExpression(node)) return null;
  const base = chainNames(node.getExpression());
  return base ? [...base, node.getName()] : null;
}

export function isTestChain(names: readonly string[] | null): boolean {
  if (!names || !TEST_ROOTS.has(names[0])) return false;
  return names.slice(1).every((n) => TEST_MODIFIERS.has(n));
}

export function readTestName(call: CallExpression): string {
  const first = call.getArguments()[0];
  const literal = first && (Node.isStringLiteral(first) || Node.isNoSubstitutionTemplateLiteral(first));
  return literal ? first.getLiteralText() : '';
}

export function toTsTestCase(call: CallExpression): TsTestCase | null {
  if (!isTestChain(chainNames(call.getExpression()))) return null;
  const fn = call.getArguments().find((a) => Node.isArrowFunction(a) || Node.isFunctionExpression(a));
  if (!fn || !(Node.isArrowFunction(fn) || Node.isFunctionExpression(fn))) return null;
  return { name: readTestName(call), line: call.getStartLineNumber(), fn };
}

export function collectTestCases(sf: SourceFile): TsTestCase[] {
  const cases: TsTestCase[] = [];
  for (const call of sf.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    const tc = toTsTestCase(call);
    if (tc) cases.push(tc);
  }
  return cases;
}

export function isAssertionCall(call: CallExpression, helpers: ReadonlySet<string>): boolean {
  const names = chainNames(call.getExpression());
  if (!names) return false;
  if (names.length === 1 && helpers.has(names[0])) return true;
  return ASSERT_ROOTS.has(names[0]) || ASSERT_METHODS.has(names[names.length - 1]);
}

export function containsAssertion(node: Node, helpers: ReadonlySet<string>): boolean {
  if (node.getDescendantsOfKind(SyntaxKind.ThrowStatement).length > 0) return true;
  return node.getDescendantsOfKind(SyntaxKind.CallExpression).some((c) => isAssertionCall(c, helpers));
}

export function collectHelperCandidates(sf: SourceFile): Map<string, Node> {
  const candidates = new Map<string, Node>();
  for (const fn of sf.getDescendantsOfKind(SyntaxKind.FunctionDeclaration)) {
    const name = fn.getName();
    if (name && /^(?:assert|expect)/.test(name)) candidates.set(name, fn);
  }
  for (const decl of sf.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    const init = decl.getInitializer();
    const isFn = init !== undefined && (Node.isArrowFunction(init) || Node.isFunctionExpression(init));
    if (isFn && /^(?:assert|expect)/.test(decl.getName())) candidates.set(decl.getName(), init);
  }
  return candidates;
}

export function collectAssertingHelpers(sf: SourceFile): Set<string> {
  const candidates = collectHelperCandidates(sf);
  const helpers = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const [name, node] of candidates) {
      if (!helpers.has(name) && containsAssertion(node, helpers)) {
        helpers.add(name);
        changed = true;
      }
    }
  }
  return helpers;
}

export function collectFrameworkImportNames(sf: SourceFile): Set<string> {
  const names = new Set<string>();
  for (const imp of sf.getImportDeclarations()) {
    if (!FRAMEWORK_MODULES.has(imp.getModuleSpecifierValue())) continue;
    const def = imp.getDefaultImport();
    const ns = imp.getNamespaceImport();
    if (def) names.add(def.getText());
    if (ns) names.add(ns.getText());
    for (const named of imp.getNamedImports()) names.add((named.getAliasNode() ?? named.getNameNode()).getText());
  }
  return names;
}

// --- literal folding -------------------------------------------------------

export function foldIdentifier(name: string, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (name === 'undefined') return { value: undefined };
  return bindings.get(name) ?? null;
}

export function foldTsAtom(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  const kind = node.getKind();
  if (kind === SyntaxKind.TrueKeyword) return { value: true };
  if (kind === SyntaxKind.FalseKeyword) return { value: false };
  if (kind === SyntaxKind.NullKeyword) return { value: null };
  if (Node.isNumericLiteral(node) || Node.isStringLiteral(node) || Node.isNoSubstitutionTemplateLiteral(node)) {
    return { value: node.getLiteralValue() };
  }
  return Node.isIdentifier(node) ? foldIdentifier(node.getText(), bindings) : null;
}

export function foldTsPrefix(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (!Node.isPrefixUnaryExpression(node)) return null;
  const operand = foldTsLiteral(node.getOperand(), bindings);
  if (!operand) return null;
  const op = node.getOperatorToken();
  if (op === SyntaxKind.ExclamationToken) return { value: !isTruthy(operand.value) };
  if (typeof operand.value !== 'number') return null;
  if (op === SyntaxKind.MinusToken) return { value: -operand.value };
  return op === SyntaxKind.PlusToken ? { value: operand.value } : null;
}

export function foldTsBinary(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (!Node.isBinaryExpression(node)) return null;
  const left = foldTsLiteral(node.getLeft(), bindings);
  const right = foldTsLiteral(node.getRight(), bindings);
  if (!left || !right) return null;
  return evaluateBinaryLiteral(node.getOperatorToken().getText(), left.value, right.value);
}

export function foldTsLiteral(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  const atom = foldTsAtom(node, bindings);
  if (atom) return atom;
  if (Node.isParenthesizedExpression(node) || Node.isAsExpression(node) || Node.isNonNullExpression(node)) {
    return foldTsLiteral(node.getExpression(), bindings);
  }
  return foldTsPrefix(node, bindings) ?? foldTsBinary(node, bindings);
}

export function collectReassignedNames(fn: TestFunction): Set<string> {
  const names = new Set<string>();
  for (const bin of fn.getDescendantsOfKind(SyntaxKind.BinaryExpression)) {
    const left = bin.getLeft();
    if (Node.isIdentifier(left) && ASSIGNMENT_OPERATOR_RE.test(bin.getOperatorToken().getText())) {
      names.add(left.getText());
    }
  }
  const updates = [
    ...fn.getDescendantsOfKind(SyntaxKind.PrefixUnaryExpression),
    ...fn.getDescendantsOfKind(SyntaxKind.PostfixUnaryExpression),
  ];
  for (const unary of updates) {
    const operand = unary.getOperand();
    const op = unary.getOperatorToken();
    if (Node.isIdentifier(operand) && (op === SyntaxKind.PlusPlusToken || op === SyntaxKind.MinusMinusToken)) {
      names.add(operand.getText());
    }
  }
  return names;
}

export function collectTsLiteralBindings(fn: TestFunction): Map<string, FoldedLiteral> {
  const reassigned = collectReassignedNames(fn);
  const seen = new Set<string>();
  const duplicated = new Set<string>();
  const bindings = new Map<string, FoldedLiteral>();
  for (const decl of fn.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    const name = decl.getName();
    if (seen.has(name)) duplicated.add(name);
    seen.add(name);
    const init = decl.getInitializer();
    const folded = init && !reassigned.has(name) ? foldTsLiteral(init, bindings) : null;
    if (folded) bindings.set(name, folded);
  }
  for (const name of duplicated) bindings.delete(name);
  return bindings;
}

// --- tautology -------------------------------------------------------------

export function isSelfReference(a: Node | undefined, b: Node | undefined): boolean {
  if (!a || !b) return false;
  const text = a.getText();
  return text === b.getText() && PLAIN_REFERENCE_RE.test(text);
}

export function parseExpectChain(node: Node): { actual: Node | undefined; negated: boolean } | null {
  let negated = false;
  let cur = node;
  while (Node.isPropertyAccessExpression(cur)) {
    const name = cur.getName();
    if (name === 'resolves' || name === 'rejects') return null;
    if (name === 'not') negated = !negated;
    cur = cur.getExpression();
  }
  if (!Node.isCallExpression(cur) || cur.getExpression().getText() !== 'expect') return null;
  return { actual: cur.getArguments()[0], negated };
}

export function equalityVerdict(
  actual: Node | undefined,
  expected: Node | undefined,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean | null {
  const a = actual ? foldTsLiteral(actual, bindings) : null;
  const b = expected ? foldTsLiteral(expected, bindings) : null;
  if (a && b) return a.value === b.value;
  return isSelfReference(actual, expected) ? true : null;
}

export function matcherVerdict(
  matcher: string,
  actual: Node | undefined,
  expected: Node | undefined,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean | null {
  if (EXPECT_EQUALITY_MATCHERS.has(matcher)) return equalityVerdict(actual, expected, bindings);
  const verdict = EXPECT_UNARY_VERDICTS[matcher];
  const folded = actual && verdict ? foldTsLiteral(actual, bindings) : null;
  return folded && verdict ? verdict(folded.value) : null;
}

export function isExpectTautology(call: CallExpression, bindings: ReadonlyMap<string, FoldedLiteral>): boolean {
  const callee = call.getExpression();
  if (!Node.isPropertyAccessExpression(callee)) return false;
  const parsed = parseExpectChain(callee.getExpression());
  if (!parsed) return false;
  const verdict = matcherVerdict(callee.getName(), parsed.actual, call.getArguments()[0], bindings);
  return verdict !== null && verdict !== parsed.negated;
}

export function isNodeAssertTautology(call: CallExpression, bindings: ReadonlyMap<string, FoldedLiteral>): boolean {
  const names = chainNames(call.getExpression());
  if (!names || names[0] !== 'assert') return false;
  const kind = NODE_ASSERT_KINDS[names.length > 1 ? names[names.length - 1] : 'ok'];
  const args = call.getArguments();
  if (kind === 'eq') return equalityVerdict(args[0], args[1], bindings) === true;
  const folded = kind && args[0] ? foldTsLiteral(args[0], bindings) : null;
  if (!folded) return false;
  return kind === 'true' ? isTruthy(folded.value) : !isTruthy(folded.value);
}

export function findTautologyLine(fn: TestFunction): number | null {
  const bindings = collectTsLiteralBindings(fn);
  for (const call of fn.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    if (isExpectTautology(call, bindings) || isNodeAssertTautology(call, bindings)) return call.getStartLineNumber();
  }
  return null;
}

// --- swallowed exceptions --------------------------------------------------

export function isNoopExpression(expr: Node): boolean {
  if (Node.isVoidExpression(expr) || Node.isIdentifier(expr) || Node.isStringLiteral(expr)) return true;
  if (!Node.isCallExpression(expr)) return false;
  return chainNames(expr.getExpression())?.[0] === 'console';
}

export function isNoopStatementNode(statement: Node): boolean {
  if (Node.isEmptyStatement(statement)) return true;
  if (Node.isReturnStatement(statement)) return statement.getExpression() === undefined;
  return Node.isExpressionStatement(statement) && isNoopExpression(statement.getExpression());
}

export function isInsideFinallyBlock(node: Node): boolean {
  for (let cur = node.getParent(); cur; cur = cur.getParent()) {
    const parent = cur.getParent();
    if (parent && Node.isTryStatement(parent) && parent.getFinallyBlock() === cur) return true;
  }
  return false;
}

export function findSwallowedCatchLine(fn: TestFunction): number | null {
  for (const clause of fn.getDescendantsOfKind(SyntaxKind.CatchClause)) {
    const noop = clause.getBlock().getStatements().every(isNoopStatementNode);
    if (noop && !isInsideFinallyBlock(clause)) return clause.getStartLineNumber();
  }
  return null;
}

// --- SUT coupling ----------------------------------------------------------

export function collectDeclaredNames(fn: TestFunction): Set<string> {
  const names = new Set<string>();
  for (const param of fn.getParameters()) {
    for (const id of param.getNameNode().getDescendantsOfKind(SyntaxKind.Identifier)) names.add(id.getText());
    names.add(param.getName());
  }
  for (const decl of fn.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    for (const id of decl.getNameNode().getDescendantsOfKind(SyntaxKind.Identifier)) names.add(id.getText());
    names.add(decl.getName());
  }
  for (const decl of fn.getDescendantsOfKind(SyntaxKind.FunctionDeclaration)) names.add(decl.getName() ?? '');
  return names;
}

export function isReferenceIdentifier(id: Node, boundary: Node): boolean {
  const parent = id.getParent();
  if (parent && Node.isPropertyAccessExpression(parent) && parent.getNameNode() === id) return false;
  if (parent && Node.isPropertyAssignment(parent) && parent.getNameNode() === id) return false;
  for (let cur: Node | undefined = id; cur && cur !== boundary; cur = cur.getParent()) {
    if (Node.isTypeNode(cur)) return false;
  }
  return true;
}

export function hasDynamicImport(fn: TestFunction): boolean {
  return fn
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .some((c) => c.getExpression().getKind() === SyntaxKind.ImportKeyword);
}

export function hasNoSutCoupling(fn: TestFunction, frameworkNames: ReadonlySet<string>): boolean {
  if (hasDynamicImport(fn)) return false;
  const declared = collectDeclaredNames(fn);
  for (const id of fn.getDescendantsOfKind(SyntaxKind.Identifier)) {
    const name = id.getText();
    const known = declared.has(name) || FRAMEWORK_GLOBALS.has(name) || frameworkNames.has(name);
    if (!known && isReferenceIdentifier(id, fn)) return false;
  }
  return true;
}

// --- per-test orchestration -----------------------------------------------

export function analyzeTestCase(tc: TsTestCase, ctx: TsAnalysisContext): TestQualityFinding[] {
  const body = tc.fn.getBody();
  const fail = (code: TestQualityViolationCode, line: number): TestQualityFinding => ({
    code,
    line,
    testName: tc.name,
  });
  if (Node.isBlock(body) && body.getStatements().length === 0) return [fail('TRIVIAL_EMPTY_TEST', tc.line)];
  const checks: Array<[TestQualityViolationCode, number | null]> = [
    ['SWALLOWED_EXCEPTION', findSwallowedCatchLine(tc.fn)],
    ['TAUTOLOGICAL_ASSERTION', findTautologyLine(tc.fn)],
  ];
  if (!containsAssertion(tc.fn, ctx.helpers)) checks.push(['ASSERTIONLESS_TEST', tc.line]);
  else if (hasNoSutCoupling(tc.fn, ctx.frameworkNames)) checks.push(['NO_SUT_COUPLING_TEST', tc.line]);
  return checks.flatMap(([code, line]) => (line === null ? [] : [fail(code, line)]));
}

export function analyzeTestSourceFile(sf: SourceFile): PolyglotAnalysis {
  const ctx: TsAnalysisContext = {
    helpers: collectAssertingHelpers(sf),
    frameworkNames: collectFrameworkImportNames(sf),
  };
  const cases = collectTestCases(sf);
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
