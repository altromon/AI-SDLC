/**
 * AI-SDLC: Gate 16 — TS/JS Local Helper Auditing, Swallowed Catch & SUT Coupling
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        TSK-099-01
 *
 * Pure ts-morph static analysis for recursive file-local helper auditing (with cycle guard),
 * hardened swallowed-exception detection (including .catch(() => {}) and assertions inside
 * finally), and module-mock / stdlib-only SUT coupling detection.
 */

import { Node, SyntaxKind } from 'ts-morph';
import type { CallExpression, SourceFile } from 'ts-morph';
import {
  bindFoldableDecl,
  chainNames,
  collectPassedObjectRoots,
  collectReassignedNames,
  collectTsLiteralBindings,
  findTautologyLine,
  isUnawaitedAsyncExpect,
  traverseReachable,
  unwrapTsNode,
} from './test-quality-ts-ast.js';
import type { LocalFnNode } from './test-quality-ts-ast.js';
import type { FoldedLiteral } from './test-quality-polyglot.js';

export interface TsAnalysisContext {
  helpers: ReadonlySet<string>;
  frameworkNames: ReadonlySet<string>;
  localFns?: ReadonlyMap<string, LocalFnNode>;
  localVarInits?: ReadonlyMap<string, Node>;
  moduleBindings?: ReadonlyMap<string, FoldedLiteral>;
  moduleMocks?: ReadonlySet<string>;
}

const ASSERT_ROOTS = new Set([
  'assert', 'fail', 'expectError', 'expectAsync', 'executeBddFeature', 'runBddScenario',
]);
const FRAMEWORK_RECEIVER_GLOBALS = new Set(['expect', 'assert', 'chai', 'vitest', 'jest']);
const FRAMEWORK_MODULES = new Set([
  'vitest', 'jest', '@jest/globals', 'node:test', 'node:assert', 'node:assert/strict', 'assert',
  'assert/strict', 'chai', 'mocha', '@playwright/test', 'supertest',
]);
const FRAMEWORK_GLOBALS = new Set([
  'expect', 'assert', 'it', 'test', 'specify', 'describe', 'vi', 'jest', 'beforeEach', 'afterEach',
  'beforeAll', 'afterAll', 'undefined', 'NaN', 'Infinity', 'fail', 'should',
]);
const PURE_STDLIB_GLOBALS = new Set([
  'Math', 'JSON', 'Array', 'Object', 'String', 'Number', 'Boolean', 'Date', 'RegExp', 'Map', 'Set',
  'WeakMap', 'WeakSet', 'Promise', 'Error', 'TypeError', 'RangeError', 'SyntaxError', 'Symbol',
  'BigInt', 'Intl', 'Reflect', 'Proxy', 'parseInt', 'parseFloat', 'isNaN', 'isFinite',
  'encodeURI', 'decodeURI', 'encodeURIComponent', 'decodeURIComponent', 'console', 'void',
]);
const INTERMEDIATE_EXPECT_PROPS = new Set([
  'not', 'resolves', 'rejects', 'soft', 'poll', 'to', 'be', 'been', 'is', 'that', 'which', 'and',
  'has', 'have', 'with', 'at', 'of', 'same', 'but', 'does', 'still', 'also',
]);
const MOCK_FACTORY_ROOTS = new Set(['vi', 'jest']);
const MOCK_FACTORY_METHODS = new Set(['fn', 'spyOn', 'mocked']);
const PREDICATE_METHODS = new Set(['find', 'findIndex', 'findLast', 'filter', 'some', 'every']);

// ---------------------------------------------------------------------------
// Framework & local function / mock collectors
// ---------------------------------------------------------------------------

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

export function isTopOrDescribeScoped(node: Node): boolean {
  let cur = node.getParent();
  while (cur) {
    if (Node.isArrowFunction(cur) || Node.isFunctionExpression(cur)) {
      const parent = cur.getParent();
      if (!parent || !Node.isCallExpression(parent)) return false;
      const names = chainNames(parent.getExpression());
      if (!names || names[0] !== 'describe') return false;
    } else if (Node.isFunctionDeclaration(cur)) {
      return false;
    }
    cur = cur.getParent();
  }
  return true;
}

export function collectAllLocalFunctions(sf: SourceFile): Map<string, LocalFnNode> {
  const fns = new Map<string, LocalFnNode>();
  for (const fn of sf.getDescendantsOfKind(SyntaxKind.FunctionDeclaration)) {
    const name = fn.getName();
    if (name && isTopOrDescribeScoped(fn)) fns.set(name, fn);
  }
  for (const decl of sf.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    const init = decl.getInitializer();
    const isFn = init !== undefined && (Node.isArrowFunction(init) || Node.isFunctionExpression(init));
    if (isFn && Node.isIdentifier(decl.getNameNode()) && isTopOrDescribeScoped(decl)) {
      fns.set(decl.getName(), init);
    }
  }
  return fns;
}

export function collectHelperCandidates(sf: SourceFile): Map<string, Node> {
  return collectAllLocalFunctions(sf);
}

export function isMockFactoryInitializer(node: Node): boolean {
  const u = unwrapTsNode(node);
  if (!Node.isCallExpression(u)) return false;
  const names = chainNames(u.getExpression());
  if (!names || names.length < 2) return false;
  return MOCK_FACTORY_ROOTS.has(names[0]) && MOCK_FACTORY_METHODS.has(names[1]);
}

export function collectModuleMockNames(sf: SourceFile): Set<string> {
  const mocks = new Set<string>();
  for (const decl of sf.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    if (!Node.isIdentifier(decl.getNameNode()) || !isTopOrDescribeScoped(decl)) continue;
    const init = decl.getInitializer();
    if (init && isMockFactoryInitializer(init)) mocks.add(decl.getName());
  }
  return mocks;
}

export function collectLocalVarInitializers(sf: SourceFile): Map<string, Node> {
  const reassigned = collectReassignedNames(sf);
  const inits = new Map<string, Node>();
  for (const decl of sf.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    if (!Node.isIdentifier(decl.getNameNode()) || !isTopOrDescribeScoped(decl)) continue;
    const name = decl.getName();
    if (reassigned.has(name)) continue;
    const init = decl.getInitializer();
    if (!init || Node.isArrowFunction(init) || Node.isFunctionExpression(init)) continue;
    if (!isMockFactoryInitializer(init)) inits.set(name, init);
  }
  return inits;
}

export function collectModuleLiteralBindings(sf: SourceFile): Map<string, FoldedLiteral> {
  const reassigned = collectReassignedNames(sf);
  const passedByRef = collectPassedObjectRoots(sf);
  const bindings = new Map<string, FoldedLiteral>();
  const seen = new Set<string>();
  const duplicated = new Set<string>();
  for (const decl of sf.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    if (!Node.isIdentifier(decl.getNameNode()) || !isTopOrDescribeScoped(decl)) continue;
    const name = decl.getName();
    if (seen.has(name)) duplicated.add(name);
    seen.add(name);
    bindFoldableDecl(name, decl.getInitializer(), bindings, reassigned, passedByRef);
  }
  for (const name of duplicated) bindings.delete(name);
  return bindings;
}

// ---------------------------------------------------------------------------
// Assertion verification (POB-01, POB-02)
// ---------------------------------------------------------------------------

export function isExpectMatcherCall(call: CallExpression, scope?: LocalFnNode): boolean {
  const callee = call.getExpression();
  if (!Node.isPropertyAccessExpression(callee)) return false;
  const names = chainNames(callee);
  if (!names || names[0] !== 'expect' || names.length < 2) return false;
  const matcher = names[names.length - 1];
  if (INTERMEDIATE_EXPECT_PROPS.has(matcher)) return false;
  if (scope && isUnawaitedAsyncExpect(call, scope)) return false;
  return true;
}

const FRAMEWORK_METHOD_NAMES = new Set(['fail', 'assert', 'expect']);

export function isFrameworkMethodAssertion(
  names: readonly string[],
  scope?: LocalFnNode,
  frameworkNames?: ReadonlySet<string>
): boolean {
  if (names.length < 2) return false;
  const last = names[names.length - 1];
  const root = names[0];
  if (last === 'toThrow' || last === 'toThrowError') return root === 'expect';
  if (!FRAMEWORK_METHOD_NAMES.has(last)) return false;
  if (FRAMEWORK_RECEIVER_GLOBALS.has(root) || frameworkNames?.has(root)) return true;
  return Boolean(scope && scope.getParameters().some((p) => p.getName() === root));
}

export function isAssertionCall(
  call: CallExpression,
  helpers: ReadonlySet<string>,
  scope?: LocalFnNode,
  frameworkNames?: ReadonlySet<string>
): boolean {
  const names = chainNames(call.getExpression());
  if (!names) return false;
  if (names.length === 1 && helpers.has(names[0])) return true;
  if (names[0] === 'expect') return isExpectMatcherCall(call, scope);
  if (ASSERT_ROOTS.has(names[0])) return true;
  return isFrameworkMethodAssertion(names, scope, frameworkNames);
}

export function containsAssertion(
  node: Node,
  helpers: ReadonlySet<string>,
  frameworkNames?: ReadonlySet<string>
): boolean {
  if (Node.isArrowFunction(node) || Node.isFunctionExpression(node) || Node.isFunctionDeclaration(node)) {
    const bindings = collectTsLiteralBindings(node);
    const { calls, hasThrow } = traverseReachable(node, bindings);
    if (hasThrow) return true;
    return calls.some((c) => isAssertionCall(c, helpers, node, frameworkNames));
  }
  if (node.getDescendantsOfKind(SyntaxKind.ThrowStatement).length > 0) return true;
  return node
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .some((c) => isAssertionCall(c, helpers, undefined, frameworkNames));
}

export function collectAssertingHelpers(
  sf: SourceFile,
  frameworkNames: ReadonlySet<string> = collectFrameworkImportNames(sf)
): Set<string> {
  const candidates = collectAllLocalFunctions(sf);
  const helpers = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const [name, fn] of candidates) {
      if (!helpers.has(name) && containsAssertion(fn, helpers, frameworkNames)) {
        helpers.add(name);
        changed = true;
      }
    }
  }
  return helpers;
}

// ---------------------------------------------------------------------------
// Swallowed catch / .catch(() => {}) detection (POB-04)
// ---------------------------------------------------------------------------

export function isNoopExpression(expr: Node): boolean {
  const u = unwrapTsNode(expr);
  if (
    Node.isVoidExpression(u) ||
    Node.isIdentifier(u) ||
    Node.isStringLiteral(u) ||
    Node.isNumericLiteral(u) ||
    Node.isNoSubstitutionTemplateLiteral(u) ||
    u.getKind() === SyntaxKind.TrueKeyword ||
    u.getKind() === SyntaxKind.FalseKeyword ||
    u.getKind() === SyntaxKind.NullKeyword
  ) {
    return true;
  }
  if (!Node.isCallExpression(u)) return false;
  return chainNames(u.getExpression())?.[0] === 'console';
}

export function isNoopVariableStatement(statement: Node): boolean {
  if (!Node.isVariableStatement(statement)) return false;
  return statement.getDeclarationList().getDeclarations().every((d) => {
    const init = d.getInitializer();
    return !init || isNoopExpression(init);
  });
}

export function isNoopStatementNode(statement: Node): boolean {
  if (Node.isEmptyStatement(statement)) return true;
  if (Node.isBlock(statement)) return statement.getStatements().every(isNoopStatementNode);
  if (Node.isReturnStatement(statement)) {
    const expr = statement.getExpression();
    return !expr || isNoopExpression(expr);
  }
  if (Node.isIfStatement(statement)) {
    const elseStmt = statement.getElseStatement();
    return isNoopStatementNode(statement.getThenStatement()) && (!elseStmt || isNoopStatementNode(elseStmt));
  }
  if (isNoopVariableStatement(statement)) return true;
  return Node.isExpressionStatement(statement) && isNoopExpression(statement.getExpression());
}

export function isInsideFinallyBlock(node: Node): boolean {
  for (let cur = node.getParent(); cur; cur = cur.getParent()) {
    const parent = cur.getParent();
    if (parent && Node.isTryStatement(parent) && parent.getFinallyBlock() === cur) return true;
  }
  return false;
}

export function catchTryHasAssertion(clause: Node, helpers: ReadonlySet<string>): boolean {
  const tryStmt = clause.getParent();
  if (!tryStmt || !Node.isTryStatement(tryStmt)) return false;
  return containsAssertion(tryStmt.getTryBlock(), helpers);
}

export function isSwallowedPromiseCatch(call: CallExpression): boolean {
  const callee = call.getExpression();
  if (!Node.isPropertyAccessExpression(callee) || callee.getName() !== 'catch') return false;
  const arg = call.getArguments()[0];
  if (!arg) return false;
  const u = unwrapTsNode(arg);
  if (!Node.isArrowFunction(u) && !Node.isFunctionExpression(u)) return false;
  const body = u.getBody();
  if (Node.isBlock(body)) return body.getStatements().every(isNoopStatementNode);
  return isNoopExpression(body);
}

export function isPredicateRejectReturn(stmt: Node): boolean {
  if (!Node.isReturnStatement(stmt)) return false;
  const expr = stmt.getExpression();
  if (!expr) return false;
  const u = unwrapTsNode(expr);
  const kind = u.getKind();
  return kind === SyntaxKind.FalseKeyword || kind === SyntaxKind.NullKeyword || (Node.isIdentifier(u) && u.getText() === 'undefined');
}

export function findEnclosingPredicateCallback(node: Node, scope: LocalFnNode): Node | null {
  for (let cur = node.getParent(); cur && cur !== scope; cur = cur.getParent()) {
    if (!Node.isArrowFunction(cur) && !Node.isFunctionExpression(cur)) continue;
    const parent = cur.getParent();
    if (!parent || !Node.isCallExpression(parent)) return null;
    const callee = parent.getExpression();
    return Node.isPropertyAccessExpression(callee) && PREDICATE_METHODS.has(callee.getName()) ? cur : null;
  }
  return null;
}

export function isPredicateParsingCatch(clause: Node, scope: LocalFnNode, helpers: ReadonlySet<string>): boolean {
  if (!Node.isCatchClause(clause)) return false;
  const stmts = clause.getBlock().getStatements();
  if (stmts.length !== 1 || !isPredicateRejectReturn(stmts[0])) return false;
  if (catchTryHasAssertion(clause, helpers)) return false;
  return findEnclosingPredicateCallback(clause, scope) !== null;
}

export function collectLocalClosureMap(fn: LocalFnNode): Map<string, LocalFnNode> {
  const candidates = new Map<string, LocalFnNode>();
  for (const decl of fn.getDescendantsOfKind(SyntaxKind.FunctionDeclaration)) {
    const name = decl.getName();
    if (name) candidates.set(name, decl);
  }
  for (const decl of fn.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    const init = decl.getInitializer();
    if (!init || !Node.isIdentifier(decl.getNameNode())) continue;
    if (Node.isArrowFunction(init) || Node.isFunctionExpression(init)) candidates.set(decl.getName(), init);
  }
  return candidates;
}

export function collectLocalAssertingClosures(
  fn: LocalFnNode,
  helpers: ReadonlySet<string>
): Set<string> {
  const candidates = collectLocalClosureMap(fn);
  const effective = new Set<string>(helpers);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [name, closure] of candidates) {
      if (!effective.has(name) && containsAssertion(closure, effective)) {
        effective.add(name);
        changed = true;
      }
    }
  }
  return effective;
}

export function findSwallowedCatchLine(
  fn: LocalFnNode,
  helpers: ReadonlySet<string> = new Set()
): number | null {
  const effectiveHelpers = collectLocalAssertingClosures(fn, helpers);
  for (const clause of fn.getDescendantsOfKind(SyntaxKind.CatchClause)) {
    const noop = clause.getBlock().getStatements().every(isNoopStatementNode);
    const exemptFinally = isInsideFinallyBlock(clause) && !catchTryHasAssertion(clause, effectiveHelpers);
    const exemptPred = isPredicateParsingCatch(clause, fn, effectiveHelpers);
    if (noop && !exemptFinally && !exemptPred) return clause.getStartLineNumber();
  }
  for (const call of fn.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    if (isSwallowedPromiseCatch(call) && !isInsideFinallyBlock(call)) return call.getStartLineNumber();
  }
  return null;
}

// ---------------------------------------------------------------------------
// Recursive local helper auditing (POB-02)
// ---------------------------------------------------------------------------

export function collectCalledLocalHelpers(
  fn: LocalFnNode,
  localFns: ReadonlyMap<string, LocalFnNode>
): string[] {
  const bindings = collectTsLiteralBindings(fn);
  const { calls } = traverseReachable(fn, bindings);
  const called: string[] = [];
  for (const call of calls) {
    const names = chainNames(call.getExpression());
    if (names && names.length === 1 && localFns.has(names[0])) called.push(names[0]);
  }
  return called;
}

export function findRecursiveHelperDefect(
  fn: LocalFnNode,
  localFns: ReadonlyMap<string, LocalFnNode>,
  helpers: ReadonlySet<string>,
  kind: 'tautology' | 'swallow',
  visited: Set<string> = new Set(),
  seedBindings: ReadonlyMap<string, FoldedLiteral> = new Map()
): number | null {
  for (const name of collectCalledLocalHelpers(fn, localFns)) {
    if (visited.has(name)) continue;
    visited.add(name);
    const target = localFns.get(name)!;
    const hit = kind === 'tautology' ? findTautologyLine(target, seedBindings) : findSwallowedCatchLine(target, helpers);
    if (hit !== null) return hit;
    const nested = findRecursiveHelperDefect(target, localFns, helpers, kind, visited, seedBindings);
    if (nested !== null) return nested;
  }
  return null;
}

// ---------------------------------------------------------------------------
// SUT coupling (POB-02 & POB-07)
// ---------------------------------------------------------------------------

export function collectDeclaredNames(fn: LocalFnNode): Set<string> {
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

export function hasDynamicImport(fn: LocalFnNode): boolean {
  return fn
    .getDescendantsOfKind(SyntaxKind.CallExpression)
    .some((c) => c.getExpression().getKind() === SyntaxKind.ImportKeyword);
}

export function isNonSutIdentifier(
  name: string,
  declared: ReadonlySet<string>,
  frameworkNames: ReadonlySet<string>,
  moduleMocks: ReadonlySet<string>
): boolean {
  return (
    declared.has(name) ||
    FRAMEWORK_GLOBALS.has(name) ||
    PURE_STDLIB_GLOBALS.has(name) ||
    frameworkNames.has(name) ||
    moduleMocks.has(name)
  );
}

export function helperHasSutCoupling(
  name: string,
  frameworkNames: ReadonlySet<string>,
  localFns: ReadonlyMap<string, LocalFnNode>,
  moduleMocks: ReadonlySet<string>,
  visited: Set<string>,
  localVarInits: ReadonlyMap<string, Node> = new Map()
): boolean {
  const helper = localFns.get(name);
  if (!helper || visited.has(name)) return false;
  visited.add(name);
  return !hasNoSutCoupling(helper, frameworkNames, localFns, moduleMocks, visited, localVarInits);
}

export function localVarHasSutReference(
  name: string,
  frameworkNames: ReadonlySet<string>,
  localFns: ReadonlyMap<string, LocalFnNode>,
  localVarInits: ReadonlyMap<string, Node>,
  moduleMocks: ReadonlySet<string>,
  visited: Set<string>
): boolean {
  if (localFns.has(name)) return helperHasSutCoupling(name, frameworkNames, localFns, moduleMocks, visited, localVarInits);
  const varInit = localVarInits.get(name);
  if (!varInit || visited.has(name)) return false;
  visited.add(name);
  return nodeHasSutReference(varInit, frameworkNames, localFns, localVarInits, moduleMocks, visited);
}

export function nodeHasSutReference(
  node: Node,
  frameworkNames: ReadonlySet<string>,
  localFns: ReadonlyMap<string, LocalFnNode>,
  localVarInits: ReadonlyMap<string, Node>,
  moduleMocks: ReadonlySet<string>,
  visited: Set<string> = new Set()
): boolean {
  const ids = Node.isIdentifier(node) ? [node] : node.getDescendantsOfKind(SyntaxKind.Identifier);
  for (const id of ids) {
    const name = id.getText();
    if (!isReferenceIdentifier(id, node) || isNonSutIdentifier(name, new Set(), frameworkNames, moduleMocks)) continue;
    if (!localFns.has(name) && !localVarInits.has(name)) return true;
    if (localVarHasSutReference(name, frameworkNames, localFns, localVarInits, moduleMocks, visited)) return true;
  }
  return false;
}

export function hasNoSutCoupling(
  fn: LocalFnNode,
  frameworkNames: ReadonlySet<string>,
  localFns: ReadonlyMap<string, LocalFnNode> = new Map(),
  moduleMocks: ReadonlySet<string> = new Set(),
  visited: Set<string> = new Set(),
  localVarInits: ReadonlyMap<string, Node> = new Map()
): boolean {
  if (hasDynamicImport(fn)) return false;
  const declared = collectDeclaredNames(fn);
  for (const id of fn.getDescendantsOfKind(SyntaxKind.Identifier)) {
    const name = id.getText();
    if (!isReferenceIdentifier(id, fn)) continue;
    if (isNonSutIdentifier(name, declared, frameworkNames, moduleMocks)) continue;
    if (!localFns.has(name) && !localVarInits.has(name)) return false;
    if (localVarHasSutReference(name, frameworkNames, localFns, localVarInits, moduleMocks, visited)) return false;
  }
  return true;
}
