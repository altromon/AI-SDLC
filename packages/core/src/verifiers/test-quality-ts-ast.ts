/**
 * AI-SDLC: Gate 16 — TS/JS AST Literal Folding, Tautology & Reachability Engine
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        TSK-099-01
 *
 * Pure ts-morph AST analysis: constant/composite literal folding with mutation guards,
 * expanded Vitest/Jest/Node/Chai tautology checks, dead-code pruning, and promise
 * consumption validation.
 */

import { Node, SyntaxKind } from 'ts-morph';
import type {
  ArrowFunction,
  CallExpression,
  FunctionDeclaration,
  FunctionExpression,
  SourceFile,
} from 'ts-morph';
import { evaluateBinaryLiteral, isTruthy } from './test-quality-polyglot.js';
import type { FoldedLiteral } from './test-quality-polyglot.js';

export type TestFunction = ArrowFunction | FunctionExpression;
export type LocalFnNode = ArrowFunction | FunctionExpression | FunctionDeclaration;
export type AstContainer = LocalFnNode | SourceFile;

export interface ParsedExpectChain {
  actual: Node | undefined;
  negated: boolean;
  asyncMod: 'resolves' | 'rejects' | null;
}

export interface ReachableTraversalResult {
  calls: CallExpression[];
  hasThrow: boolean;
  identifiers: Node[];
}

const ASSIGNMENT_OPERATOR_RE = /^(?:=|[-+*/%&|^]=|\*\*=|<<=|>>>?=|&&=|\|\|=|\?\?=)$/;
const PLAIN_REFERENCE_RE =
  /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\[\s*(?:\d+|'[^']*'|"[^"]*"|[A-Za-z_$][\w$]*)\s*\])*$/;
const SAFE_REGEX_NESTED_QUANTIFIER_RE = /\([^)]*[+*][^)]*\)[+*?]/;
const MUTATING_METHODS = new Set([
  'push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'set', 'delete', 'clear', 'add',
]);

const EXPECT_EQUALITY_MATCHERS = new Set(['toBe', 'toEqual', 'toStrictEqual', 'equal', 'eql', 'equals', 'eq']);
const EXPECT_RELATIONAL_MATCHERS = new Set([
  'toBeGreaterThan', 'above', 'toBeGreaterThanOrEqual', 'toBeLessThan', 'below', 'toBeLessThanOrEqual',
]);
const EXPECT_CONTAIN_MATCHERS = new Set(['toContain', 'toContainEqual', 'include', 'contain']);
const EXPECT_REGEX_MATCHERS = new Set(['toMatch', 'match']);
const EXPECT_LENGTH_MATCHERS = new Set(['toHaveLength', 'lengthOf']);
const EXPECT_UNARY_VERDICTS: Readonly<Partial<Record<string, (v: unknown) => boolean>>> = {
  toBeTruthy: (v) => isTruthy(v),
  toBeFalsy: (v) => !isTruthy(v),
  toBeNull: (v) => v === null,
  toBeUndefined: (v) => v === undefined,
  toBeDefined: (v) => v !== undefined,
};
const NODE_ASSERT_KINDS: Readonly<Partial<Record<string, 'true' | 'false' | 'eq' | 'neq'>>> = {
  ok: 'true', isTrue: 'true', true: 'true', isFalse: 'false',
  equal: 'eq', strictEqual: 'eq', deepEqual: 'eq', deepStrictEqual: 'eq', equals: 'eq', strict: 'eq', eql: 'eq',
  notEqual: 'neq', notStrictEqual: 'neq', notDeepEqual: 'neq', notDeepStrictEqual: 'neq', notEquals: 'neq',
};
const CALL_ARG_MATCHERS = new Set([
  'toHaveBeenCalledWith', 'toHaveBeenLastCalledWith', 'toHaveBeenNthCalledWith',
]);
const ASSERTION_CALL_ROOTS = new Set(['expect', 'assert']);
const READONLY_SINGLE_CALLS = new Set(['Boolean', 'String', 'Number']);
const READONLY_STATIC_CALLS = new Set([
  'Array.isArray', 'JSON.stringify', 'Object.keys', 'Object.values', 'Object.entries',
  'Object.getOwnPropertyNames', 'Object.isFrozen',
]);
const PROMISE_ALL_METHODS = new Set(['all', 'allSettled']);
const EMPTY_ARRAY_ITER_METHODS = new Set([
  'forEach', 'map', 'filter', 'flatMap', 'some', 'every', 'find', 'findIndex', 'reduce', 'reduceRight',
]);

// ---------------------------------------------------------------------------
// Chain & unwrapping helpers
// ---------------------------------------------------------------------------

export function chainNames(node: Node): string[] | null {
  if (Node.isIdentifier(node)) return [node.getText()];
  if (Node.isCallExpression(node)) return chainNames(node.getExpression());
  if (Node.isTaggedTemplateExpression(node)) return chainNames(node.getTag());
  if (!Node.isPropertyAccessExpression(node)) return null;
  const base = chainNames(node.getExpression());
  return base ? [...base, node.getName()] : null;
}

export function unwrapTsNode(node: Node): Node {
  let cur = node;
  while (
    Node.isParenthesizedExpression(cur) ||
    Node.isAsExpression(cur) ||
    Node.isNonNullExpression(cur)
  ) {
    cur = cur.getExpression();
  }
  return cur;
}

export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

export function deepObjectEqual(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepLiteralEqual(a[k], b[k]));
}

export function deepLiteralEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepLiteralEqual(v, b[i]));
  }
  return isPlainObject(a) && isPlainObject(b) ? deepObjectEqual(a, b) : false;
}

// ---------------------------------------------------------------------------
// Literal folding (primitives, arrays, objects, templates, short-circuit, ternary, comma)
// ---------------------------------------------------------------------------

export function foldIdentifier(name: string, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (name === 'undefined') return { value: undefined };
  return bindings.get(name) ?? null;
}

export function foldArrayLiteral(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (!Node.isArrayLiteralExpression(node)) return null;
  const items: unknown[] = [];
  for (const el of node.getElements()) {
    if (Node.isSpreadElement(el)) return null;
    const folded = foldTsLiteral(el, bindings);
    if (!folded) return null;
    items.push(folded.value);
  }
  return { value: items };
}

export function foldObjectProperty(
  prop: Node,
  bindings: ReadonlyMap<string, FoldedLiteral>
): [string, unknown] | null {
  if (Node.isPropertyAssignment(prop)) {
    const nameNode = prop.getNameNode();
    if (Node.isComputedPropertyName(nameNode)) return null;
    const key = Node.isStringLiteral(nameNode) ? nameNode.getLiteralValue() : nameNode.getText();
    const init = prop.getInitializer();
    const folded = init ? foldTsLiteral(init, bindings) : null;
    return folded ? [key, folded.value] : null;
  }
  if (!Node.isShorthandPropertyAssignment(prop)) return null;
  const key = prop.getName();
  const folded = foldIdentifier(key, bindings);
  return folded ? [key, folded.value] : null;
}

export function foldObjectLiteral(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (!Node.isObjectLiteralExpression(node)) return null;
  const record: Record<string, unknown> = {};
  for (const prop of node.getProperties()) {
    const entry = foldObjectProperty(prop, bindings);
    if (!entry) return null;
    record[entry[0]] = entry[1];
  }
  return { value: record };
}

export function foldTemplateExpression(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (!Node.isTemplateExpression(node)) return null;
  let out = node.getHead().getLiteralText();
  for (const span of node.getTemplateSpans()) {
    const folded = foldTsLiteral(span.getExpression(), bindings);
    if (!folded || (typeof folded.value === 'object' && folded.value !== null)) return null;
    out += `${String(folded.value)}${span.getLiteral().getLiteralText()}`;
  }
  return { value: out };
}

export function foldTsAtom(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  const kind = node.getKind();
  if (kind === SyntaxKind.TrueKeyword) return { value: true };
  if (kind === SyntaxKind.FalseKeyword) return { value: false };
  if (kind === SyntaxKind.NullKeyword) return { value: null };
  if (Node.isNumericLiteral(node) || Node.isStringLiteral(node) || Node.isNoSubstitutionTemplateLiteral(node)) {
    return { value: node.getLiteralValue() };
  }
  if (Node.isIdentifier(node)) return foldIdentifier(node.getText(), bindings);
  return foldArrayLiteral(node, bindings) ?? foldObjectLiteral(node, bindings) ?? foldTemplateExpression(node, bindings);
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

export function foldOrShortCircuit(left: FoldedLiteral | null, right: FoldedLiteral | null): FoldedLiteral | null {
  if (left && isTruthy(left.value)) return left;
  return !left && right?.value === true ? right : null;
}

export function foldAndShortCircuit(left: FoldedLiteral | null, right: FoldedLiteral | null): FoldedLiteral | null {
  if (left && !isTruthy(left.value)) return left;
  return !left && right?.value === false ? right : null;
}

export function foldShortCircuit(
  op: string,
  left: FoldedLiteral | null,
  right: FoldedLiteral | null
): FoldedLiteral | null {
  if (op === '||') return foldOrShortCircuit(left, right);
  return op === '&&' ? foldAndShortCircuit(left, right) : null;
}

export function foldTsBinary(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (!Node.isBinaryExpression(node)) return null;
  const op = node.getOperatorToken().getText();
  if (op === ',') return foldTsLiteral(node.getRight(), bindings);
  const left = foldTsLiteral(node.getLeft(), bindings);
  const right = foldTsLiteral(node.getRight(), bindings);
  const shortCircuit = foldShortCircuit(op, left, right);
  if (shortCircuit) return shortCircuit;
  return left && right ? evaluateBinaryLiteral(op, left.value, right.value) : null;
}

export function foldTsPropertyAccess(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (!Node.isPropertyAccessExpression(node)) return null;
  const target = foldTsLiteral(node.getExpression(), bindings);
  if (!target) return null;
  const prop = node.getName();
  if ((Array.isArray(target.value) || typeof target.value === 'string') && prop === 'length') {
    return { value: target.value.length };
  }
  if (target.value && typeof target.value === 'object' && !Array.isArray(target.value)) {
    const rec = target.value as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(rec, prop)) return { value: rec[prop] };
  }
  return null;
}

export function foldTsConditional(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (!Node.isConditionalExpression(node)) return null;
  const cond = foldTsLiteral(node.getCondition(), bindings);
  if (cond) return foldTsLiteral(isTruthy(cond.value) ? node.getWhenTrue() : node.getWhenFalse(), bindings);
  const whenTrue = foldTsLiteral(node.getWhenTrue(), bindings);
  const whenFalse = foldTsLiteral(node.getWhenFalse(), bindings);
  if (whenTrue && whenFalse && deepLiteralEqual(whenTrue.value, whenFalse.value)) return whenTrue;
  return null;
}

export function foldTsLiteral(node: Node, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  const cur = unwrapTsNode(node);
  return (
    foldTsAtom(cur, bindings) ??
    foldTsPropertyAccess(cur, bindings) ??
    foldTsConditional(cur, bindings) ??
    foldTsPrefix(cur, bindings) ??
    foldTsBinary(cur, bindings)
  );
}

export function rootIdentifierName(node: Node): string | null {
  let cur = unwrapTsNode(node);
  while (Node.isPropertyAccessExpression(cur) || Node.isElementAccessExpression(cur)) {
    cur = unwrapTsNode(cur.getExpression());
  }
  return Node.isIdentifier(cur) ? cur.getText() : null;
}

export function collectUnaryUpdateRoots(fn: AstContainer, names: Set<string>): void {
  const updates = [
    ...fn.getDescendantsOfKind(SyntaxKind.PrefixUnaryExpression),
    ...fn.getDescendantsOfKind(SyntaxKind.PostfixUnaryExpression),
  ];
  for (const unary of updates) {
    const op = unary.getOperatorToken();
    if (op !== SyntaxKind.PlusPlusToken && op !== SyntaxKind.MinusMinusToken) continue;
    const root = rootIdentifierName(unary.getOperand());
    if (root) names.add(root);
  }
}

export function collectMutationCallRoots(fn: AstContainer, names: Set<string>): void {
  for (const del of fn.getDescendantsOfKind(SyntaxKind.DeleteExpression)) {
    const root = rootIdentifierName(del.getExpression());
    if (root) names.add(root);
  }
  for (const call of fn.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    const callee = call.getExpression();
    if (!Node.isPropertyAccessExpression(callee) || !MUTATING_METHODS.has(callee.getName())) continue;
    const root = rootIdentifierName(callee.getExpression());
    if (root) names.add(root);
  }
}

export function collectReassignedNames(fn: AstContainer): Set<string> {
  const names = new Set<string>();
  for (const bin of fn.getDescendantsOfKind(SyntaxKind.BinaryExpression)) {
    if (!ASSIGNMENT_OPERATOR_RE.test(bin.getOperatorToken().getText())) continue;
    const root = rootIdentifierName(bin.getLeft());
    if (root) names.add(root);
  }
  collectUnaryUpdateRoots(fn, names);
  collectMutationCallRoots(fn, names);
  return names;
}

const PROMISE_COMBINATORS = new Set(['then', 'catch', 'finally']);

export function isReadOnlyStdlibCall(names: readonly string[] | null): boolean {
  if (!names || names.length === 0) return false;
  if (ASSERTION_CALL_ROOTS.has(names[0]) || names[0] === 'console') return true;
  if (names.length === 1) return READONLY_SINGLE_CALLS.has(names[0]);
  return names.length === 2 && READONLY_STATIC_CALLS.has(`${names[0]}.${names[1]}`);
}

export function collectPassedObjectRoots(fn: AstContainer): Set<string> {
  const passed = new Set<string>();
  const argLists: Array<readonly Node[]> = [];
  for (const call of fn.getDescendantsOfKind(SyntaxKind.CallExpression)) {
    if (!isReadOnlyStdlibCall(chainNames(call.getExpression()))) argLists.push(call.getArguments());
  }
  for (const expr of fn.getDescendantsOfKind(SyntaxKind.NewExpression)) {
    argLists.push(expr.getArguments());
  }
  for (const args of argLists) {
    for (const arg of args) {
      const root = rootIdentifierName(arg);
      if (root) passed.add(root);
    }
  }
  return passed;
}

export function isMutableFoldedObject(folded: FoldedLiteral): boolean {
  return typeof folded.value === 'object' && folded.value !== null;
}

export function seedInheritedBindings(
  seed: ReadonlyMap<string, FoldedLiteral>,
  reassigned: ReadonlySet<string>,
  passedByRef: ReadonlySet<string>
): Map<string, FoldedLiteral> {
  const bindings = new Map<string, FoldedLiteral>();
  for (const [name, folded] of seed) {
    if (reassigned.has(name)) continue;
    if (passedByRef.has(name) && isMutableFoldedObject(folded)) continue;
    bindings.set(name, folded);
  }
  return bindings;
}

export function bindFoldableDecl(
  name: string,
  init: Node | undefined,
  bindings: Map<string, FoldedLiteral>,
  reassigned: ReadonlySet<string>,
  passedByRef: ReadonlySet<string>
): void {
  bindings.delete(name);
  if (!init || reassigned.has(name)) return;
  const folded = foldTsLiteral(init, bindings);
  if (folded && !(passedByRef.has(name) && isMutableFoldedObject(folded))) bindings.set(name, folded);
}

export function collectTsLiteralBindings(
  fn: LocalFnNode,
  seed: ReadonlyMap<string, FoldedLiteral> = new Map()
): Map<string, FoldedLiteral> {
  const reassigned = collectReassignedNames(fn);
  const passedByRef = collectPassedObjectRoots(fn);
  const bindings = seedInheritedBindings(seed, reassigned, passedByRef);
  const seen = new Set<string>();
  const duplicated = new Set<string>();
  for (const decl of fn.getDescendantsOfKind(SyntaxKind.VariableDeclaration)) {
    if (!Node.isIdentifier(decl.getNameNode())) continue;
    const name = decl.getName();
    if (seen.has(name)) duplicated.add(name);
    seen.add(name);
    bindFoldableDecl(name, decl.getInitializer(), bindings, reassigned, passedByRef);
  }
  for (const name of duplicated) bindings.delete(name);
  return bindings;
}

// ---------------------------------------------------------------------------
// Tautology matchers (POB-01 & POB-05)
// ---------------------------------------------------------------------------

export function isSelfReference(a: Node | undefined, b: Node | undefined): boolean {
  if (!a || !b) return false;
  const textA = unwrapTsNode(a).getText().replace(/\s+/g, '');
  const textB = unwrapTsNode(b).getText().replace(/\s+/g, '');
  return textA === textB && PLAIN_REFERENCE_RE.test(textA);
}

export function unwrapPromiseStaticArg(node: Node | undefined, mod: 'resolves' | 'rejects'): Node | undefined {
  if (!node) return undefined;
  const unwrapped = unwrapTsNode(node);
  if (!Node.isCallExpression(unwrapped)) return undefined;
  const names = chainNames(unwrapped.getExpression());
  const expected = mod === 'resolves' ? 'resolve' : 'reject';
  if (names && names.length === 2 && names[0] === 'Promise' && names[1] === expected) {
    return unwrapped.getArguments()[0];
  }
  return undefined;
}

export function unwrapPollCallbackExpr(arg: Node | undefined): Node | undefined {
  if (!arg) return undefined;
  const u = unwrapTsNode(arg);
  if (!Node.isArrowFunction(u) && !Node.isFunctionExpression(u)) return undefined;
  const body = u.getBody();
  if (!Node.isBlock(body)) return body;
  const stmts = body.getStatements();
  return stmts.length === 1 && Node.isReturnStatement(stmts[0]) ? stmts[0].getExpression() : undefined;
}

export function extractExpectActual(call: CallExpression): Node | undefined {
  const callee = call.getExpression();
  if (Node.isIdentifier(callee) && callee.getText() === 'expect') return call.getArguments()[0];
  if (!Node.isPropertyAccessExpression(callee)) return undefined;
  const base = callee.getExpression();
  if (!Node.isIdentifier(base) || base.getText() !== 'expect') return undefined;
  const prop = callee.getName();
  if (prop === 'soft') return call.getArguments()[0];
  return prop === 'poll' ? unwrapPollCallbackExpr(call.getArguments()[0]) : undefined;
}

export function isExpectRootCall(node: Node): node is CallExpression {
  if (!Node.isCallExpression(node)) return false;
  const callee = node.getExpression();
  if (Node.isIdentifier(callee)) return callee.getText() === 'expect';
  if (!Node.isPropertyAccessExpression(callee)) return false;
  const prop = callee.getName();
  return callee.getExpression().getText() === 'expect' && (prop === 'soft' || prop === 'poll');
}

export function parseExpectChain(node: Node): ParsedExpectChain | null {
  let negated = false;
  let asyncMod: 'resolves' | 'rejects' | null = null;
  let cur = node;
  while (Node.isPropertyAccessExpression(cur)) {
    const name = cur.getName();
    if (name === 'resolves' || name === 'rejects') asyncMod = name;
    else if (name === 'not') negated = !negated;
    cur = cur.getExpression();
  }
  if (!isExpectRootCall(cur)) return null;
  const rawActual = extractExpectActual(cur);
  const actual = asyncMod ? unwrapPromiseStaticArg(rawActual, asyncMod) : rawActual;
  return { actual, negated, asyncMod };
}

export function equalityVerdict(
  actual: Node | undefined,
  expected: Node | undefined,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean | null {
  const a = actual ? foldTsLiteral(actual, bindings) : null;
  const b = expected ? foldTsLiteral(expected, bindings) : null;
  if (a && b) return deepLiteralEqual(a.value, b.value);
  return isSelfReference(actual, expected) ? true : null;
}

export function relationalVerdict(matcher: string, a: number, b: number): boolean {
  if (matcher === 'toBeGreaterThan' || matcher === 'above') return a > b;
  if (matcher === 'toBeGreaterThanOrEqual') return a >= b;
  if (matcher === 'toBeLessThan' || matcher === 'below') return a < b;
  return a <= b;
}

export function regexMatcherVerdict(actual: unknown, expected: Node | undefined, bindings: ReadonlyMap<string, FoldedLiteral>): boolean | null {
  if (typeof actual !== 'string' || !expected) return null;
  const unwrapped = unwrapTsNode(expected);
  if (Node.isRegularExpressionLiteral(unwrapped)) {
    const raw = unwrapped.getText();
    if (raw.length > 100 || SAFE_REGEX_NESTED_QUANTIFIER_RE.test(raw)) return null;
    try {
      return unwrapped.getLiteralValue().test(actual);
    } catch {
      return null;
    }
  }
  const strExp = foldTsLiteral(unwrapped, bindings);
  return strExp && typeof strExp.value === 'string' ? actual.includes(strExp.value) : null;
}

export function isUniversalMatcherArg(expected: Node | undefined): boolean {
  if (!expected) return false;
  const cur = unwrapTsNode(expected);
  if (!Node.isCallExpression(cur)) return false;
  const names = chainNames(cur.getExpression());
  return Boolean(names && names.length === 2 && names[0] === 'expect' && names[1] === 'anything');
}

export function containOrLengthVerdict(matcher: string, aVal: unknown, bVal: unknown): boolean | null {
  if (EXPECT_CONTAIN_MATCHERS.has(matcher)) {
    if (typeof aVal === 'string' && typeof bVal === 'string') return aVal.includes(bVal);
    return Array.isArray(aVal) ? aVal.some((el) => deepLiteralEqual(el, bVal)) : null;
  }
  if (!EXPECT_LENGTH_MATCHERS.has(matcher) || typeof bVal !== 'number') return null;
  return Array.isArray(aVal) || typeof aVal === 'string' ? aVal.length === bVal : null;
}

export function isEmptyObjectArg(expected: Node | undefined): boolean {
  if (!expected) return false;
  const u = unwrapTsNode(expected);
  return Node.isObjectLiteralExpression(u) && u.getProperties().length === 0;
}

export function binaryExtendedVerdict(matcher: string, aVal: unknown, bVal: unknown): boolean | null {
  if (EXPECT_RELATIONAL_MATCHERS.has(matcher) && typeof aVal === 'number' && typeof bVal === 'number') {
    return relationalVerdict(matcher, aVal, bVal);
  }
  return containOrLengthVerdict(matcher, aVal, bVal);
}

export function extendedMatcherVerdict(
  matcher: string,
  actual: Node | undefined,
  expected: Node | undefined,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean | null {
  if (matcher === 'toMatchObject' && isEmptyObjectArg(expected)) return true;
  const a = actual ? foldTsLiteral(actual, bindings) : null;
  if (!a) return null;
  if (EXPECT_REGEX_MATCHERS.has(matcher)) return regexMatcherVerdict(a.value, expected, bindings);
  const b = expected ? foldTsLiteral(expected, bindings) : null;
  return b ? binaryExtendedVerdict(matcher, a.value, b.value) : null;
}

export function shortCircuitTruthinessVerdict(
  matcher: string,
  actual: Node | undefined,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean | null {
  if (!actual || (matcher !== 'toBeTruthy' && matcher !== 'toBeFalsy')) return null;
  const u = unwrapTsNode(actual);
  if (!Node.isBinaryExpression(u)) return null;
  const op = u.getOperatorToken().getText();
  const right = foldTsLiteral(u.getRight(), bindings);
  if (!right) return null;
  if (op === '||' && isTruthy(right.value)) return matcher === 'toBeTruthy';
  if (op === '&&' && !isTruthy(right.value)) return matcher === 'toBeFalsy';
  return null;
}

export function matcherVerdict(
  matcher: string,
  actual: Node | undefined,
  expected: Node | undefined,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean | null {
  if (isUniversalMatcherArg(expected)) return true;
  if (EXPECT_EQUALITY_MATCHERS.has(matcher)) return equalityVerdict(actual, expected, bindings);
  const verdict = EXPECT_UNARY_VERDICTS[matcher];
  if (verdict) {
    const folded = actual ? foldTsLiteral(actual, bindings) : null;
    return folded ? verdict(folded.value) : shortCircuitTruthinessVerdict(matcher, actual, bindings);
  }
  return extendedMatcherVerdict(matcher, actual, expected, bindings);
}

export function isVacuousUniversalCall(matcher: string, args: readonly Node[]): boolean {
  if (args.length === 0) return false;
  if (CALL_ARG_MATCHERS.has(matcher)) return args.every(isUniversalMatcherArg);
  return args.length === 1 && isUniversalMatcherArg(args[0]);
}

export function isExpectTautology(call: CallExpression, bindings: ReadonlyMap<string, FoldedLiteral>): boolean {
  const callee = call.getExpression();
  if (!Node.isPropertyAccessExpression(callee)) return false;
  const parsed = parseExpectChain(callee.getExpression());
  if (!parsed) return false;
  const matcher = callee.getName();
  const args = call.getArguments();
  if (isVacuousUniversalCall(matcher, args)) return !parsed.negated;
  if (CALL_ARG_MATCHERS.has(matcher)) return false;
  const verdict = matcherVerdict(matcher, parsed.actual, args[0], bindings);
  return verdict !== null && verdict !== parsed.negated;
}

export function inequalityLiteralVerdict(
  aNode: Node | undefined,
  bNode: Node | undefined,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean {
  const a = aNode ? foldTsLiteral(aNode, bindings) : null;
  const b = bNode ? foldTsLiteral(bNode, bindings) : null;
  return a !== null && b !== null && !deepLiteralEqual(a.value, b.value);
}

export function isNodeAssertTautology(call: CallExpression, bindings: ReadonlyMap<string, FoldedLiteral>): boolean {
  const names = chainNames(call.getExpression());
  if (!names || names[0] !== 'assert') return false;
  const kind = NODE_ASSERT_KINDS[names.length > 1 ? names[names.length - 1] : 'ok'];
  const args = call.getArguments();
  if (kind === 'eq') return equalityVerdict(args[0], args[1], bindings) === true;
  if (kind === 'neq') return inequalityLiteralVerdict(args[0], args[1], bindings);
  const folded = kind && args[0] ? foldTsLiteral(args[0], bindings) : null;
  if (!folded) return false;
  return kind === 'true' ? isTruthy(folded.value) : !isTruthy(folded.value);
}

// ---------------------------------------------------------------------------
// Promise consumption & dead-code-pruned reachability (POB-01 & POB-03)
// ---------------------------------------------------------------------------

export function hasPrecedingTerminator(stmt: Node, block: Node): boolean {
  if (!Node.isBlock(block)) return false;
  for (const s of block.getStatements()) {
    if (s === stmt) return false;
    if (isTerminatingStatement(s)) return true;
  }
  return false;
}

export function isDeadIfBranch(cur: Node, parent: Node, bindings: ReadonlyMap<string, FoldedLiteral>): boolean {
  if (!Node.isIfStatement(parent)) return false;
  const cond = foldTsLiteral(parent.getExpression(), bindings);
  if (!cond) return false;
  const truthy = isTruthy(cond.value);
  return (cur === parent.getThenStatement() && !truthy) || (cur === parent.getElseStatement() && truthy);
}

export function isDeadBranchParent(cur: Node, parent: Node, bindings: ReadonlyMap<string, FoldedLiteral>): boolean {
  if (isDeadIfBranch(cur, parent, bindings)) return true;
  if (Node.isWhileStatement(parent)) {
    const cond = foldTsLiteral(parent.getExpression(), bindings);
    return Boolean(cond && !isTruthy(cond.value));
  }
  if (Node.isForOfStatement(parent) || Node.isForInStatement(parent)) {
    const expr = unwrapTsNode(parent.getExpression());
    return Node.isArrayLiteralExpression(expr) && expr.getElements().length === 0;
  }
  return hasPrecedingTerminator(cur, parent);
}

export function isNodeInDeadCode(
  node: Node,
  scope: LocalFnNode,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean {
  for (let cur: Node | undefined = node; cur && cur !== scope; cur = cur.getParent()) {
    const parent = cur.getParent();
    if (parent && isDeadBranchParent(cur, parent, bindings)) return true;
  }
  return false;
}

export function isVarConsumedAsPromise(
  varName: string,
  scope: LocalFnNode,
  bindings: ReadonlyMap<string, FoldedLiteral> = new Map()
): boolean {
  for (const id of scope.getDescendantsOfKind(SyntaxKind.Identifier)) {
    if (id.getText() !== varName) continue;
    const parent = id.getParent();
    if (parent && (Node.isAwaitExpression(parent) || Node.isReturnStatement(parent))) {
      if (!isNodeInDeadCode(id, scope, bindings)) return true;
    }
  }
  return false;
}

export function isPromiseAllCall(node: Node): boolean {
  if (!Node.isCallExpression(node)) return false;
  const names = chainNames(node.getExpression());
  return Boolean(names && names.length === 2 && names[0] === 'Promise' && PROMISE_ALL_METHODS.has(names[1]));
}

export function isPromiseCombinatorAccess(cur: Node, parent: Node): boolean {
  return (
    Node.isPropertyAccessExpression(parent) &&
    parent.getExpression() === cur &&
    PROMISE_COMBINATORS.has(parent.getName())
  );
}

export function nextPromiseChainParent(cur: Node, parent: Node): Node | null {
  if (Node.isParenthesizedExpression(parent) || Node.isAsExpression(parent) || Node.isNonNullExpression(parent)) {
    return parent;
  }
  const grand = parent.getParent();
  if (Node.isArrayLiteralExpression(parent)) return grand && isPromiseAllCall(grand) ? grand : null;
  if (isPromiseCombinatorAccess(cur, parent)) return grand && Node.isCallExpression(grand) ? grand : null;
  return null;
}

export function isDirectPromiseConsumer(parent: Node, scope: LocalFnNode): boolean {
  if (Node.isAwaitExpression(parent) || Node.isReturnStatement(parent)) return true;
  return parent === scope && Node.isArrowFunction(scope) && !Node.isBlock(scope.getBody());
}

export function isPromiseConsumed(
  node: Node,
  scope: LocalFnNode,
  bindings: ReadonlyMap<string, FoldedLiteral> = new Map()
): boolean {
  let cur: Node | undefined = node;
  while (cur && cur !== scope) {
    const parent: Node | undefined = cur.getParent();
    if (!parent) return false;
    if (isDirectPromiseConsumer(parent, scope)) return true;
    if (Node.isVariableDeclaration(parent) && Node.isIdentifier(parent.getNameNode())) {
      return isVarConsumedAsPromise(parent.getName(), scope, bindings);
    }
    const next = nextPromiseChainParent(cur, parent);
    if (!next) return false;
    cur = next;
  }
  return false;
}

export function isUnawaitedAsyncExpect(
  call: CallExpression,
  scope: LocalFnNode,
  bindings: ReadonlyMap<string, FoldedLiteral> = new Map()
): boolean {
  const names = chainNames(call.getExpression());
  if (!names || names[0] !== 'expect') return false;
  const hasAsync = names.includes('resolves') || names.includes('rejects');
  return hasAsync && !isPromiseConsumed(call, scope, bindings);
}

export interface ReachState {
  scope: LocalFnNode;
  bindings: ReadonlyMap<string, FoldedLiteral>;
  localClosures: Map<string, LocalFnNode>;
  visitedClosures: Set<string>;
  calls: CallExpression[];
  identifiers: Node[];
  hasThrow: boolean;
}

export function isTerminatingStatement(stmt: Node): boolean {
  return (
    Node.isReturnStatement(stmt) ||
    Node.isThrowStatement(stmt) ||
    Node.isBreakStatement(stmt) ||
    Node.isContinueStatement(stmt)
  );
}

export function walkBlockStatements(stmts: readonly Node[], st: ReachState): void {
  for (const stmt of stmts) {
    walkReachNode(stmt, st);
    if (isTerminatingStatement(stmt)) break;
  }
}

export function walkCallCallee(callee: Node, st: ReachState): void {
  if (Node.isArrowFunction(callee) || Node.isFunctionExpression(callee)) {
    walkReachNode(callee.getBody(), st);
    return;
  }
  walkReachNode(callee, st);
  if (!Node.isIdentifier(callee)) return;
  const name = callee.getText();
  const closure = st.localClosures.get(name);
  if (closure && !st.visitedClosures.has(name)) {
    st.visitedClosures.add(name);
    walkReachNode(closure.getBody() ?? closure, st);
  }
}

export function isEmptyArrayIterCall(callee: Node): boolean {
  if (!Node.isPropertyAccessExpression(callee) || !EMPTY_ARRAY_ITER_METHODS.has(callee.getName())) return false;
  const target = unwrapTsNode(callee.getExpression());
  return Node.isArrayLiteralExpression(target) && target.getElements().length === 0;
}

export function walkCallArgument(
  arg: Node,
  call: CallExpression,
  isPromiseCb: boolean,
  skipClosure: boolean,
  st: ReachState
): void {
  const u = unwrapTsNode(arg);
  if (!Node.isArrowFunction(u) && !Node.isFunctionExpression(u)) {
    walkReachNode(arg, st);
    return;
  }
  if (!skipClosure && (!isPromiseCb || isPromiseConsumed(call, st.scope, st.bindings))) {
    walkReachNode(u.getBody(), st);
  }
}

export function walkCallNode(call: CallExpression, st: ReachState): void {
  st.calls.push(call);
  const callee = unwrapTsNode(call.getExpression());
  walkCallCallee(callee, st);
  const names = chainNames(callee);
  const isPromiseCb =
    Node.isPropertyAccessExpression(callee) && Boolean(names && PROMISE_COMBINATORS.has(names[names.length - 1]));
  const skipClosure =
    Boolean(names && names.length === 1 && names[0] === 'expect') || isEmptyArrayIterCall(callee);
  for (const arg of call.getArguments()) {
    walkCallArgument(arg, call, isPromiseCb, skipClosure, st);
  }
}

export function walkIfNode(node: Node, st: ReachState): void {
  if (!Node.isIfStatement(node)) return;
  walkReachNode(node.getExpression(), st);
  const cond = foldTsLiteral(node.getExpression(), st.bindings);
  if (!cond || isTruthy(cond.value)) walkReachNode(node.getThenStatement(), st);
  const elseStmt = node.getElseStatement();
  if (elseStmt && (!cond || !isTruthy(cond.value))) walkReachNode(elseStmt, st);
}

export function walkIterLoopNode(node: Node, st: ReachState): void {
  if (!Node.isForOfStatement(node) && !Node.isForInStatement(node)) return;
  const expr = unwrapTsNode(node.getExpression());
  walkReachNode(expr, st);
  if (Node.isArrayLiteralExpression(expr) && expr.getElements().length === 0) return;
  walkReachNode(node.getStatement(), st);
}

export function walkCondLoopNode(node: Node, st: ReachState): void {
  if (Node.isWhileStatement(node)) {
    const cond = foldTsLiteral(node.getExpression(), st.bindings);
    if (cond && !isTruthy(cond.value)) return;
    walkReachNode(node.getExpression(), st);
    walkReachNode(node.getStatement(), st);
  } else if (Node.isForStatement(node)) {
    const condExpr = node.getCondition();
    const cond = condExpr ? foldTsLiteral(condExpr, st.bindings) : null;
    if (!cond || isTruthy(cond.value)) walkReachNode(node.getStatement(), st);
  }
}

export function walkDeclarationNode(node: Node, st: ReachState): boolean {
  if (Node.isFunctionDeclaration(node)) {
    const name = node.getName();
    if (name) st.localClosures.set(name, node);
    return true;
  }
  if (!Node.isVariableDeclaration(node)) return false;
  const init = node.getInitializer();
  if (init && (Node.isArrowFunction(init) || Node.isFunctionExpression(init))) {
    if (Node.isIdentifier(node.getNameNode())) st.localClosures.set(node.getName(), init);
    return true;
  }
  if (init) walkReachNode(init, st);
  return true;
}

export function walkControlNode(node: Node, st: ReachState): boolean {
  if (Node.isBlock(node)) {
    walkBlockStatements(node.getStatements(), st);
    return true;
  }
  if (Node.isIfStatement(node)) {
    walkIfNode(node, st);
    return true;
  }
  if (Node.isForOfStatement(node) || Node.isForInStatement(node)) {
    walkIterLoopNode(node, st);
    return true;
  }
  if (Node.isWhileStatement(node) || Node.isForStatement(node)) {
    walkCondLoopNode(node, st);
    return true;
  }
  return false;
}

export function walkReachNode(node: Node, st: ReachState): void {
  if (walkControlNode(node, st) || walkDeclarationNode(node, st)) return;
  if (Node.isArrowFunction(node) || Node.isFunctionExpression(node)) return;
  if (Node.isThrowStatement(node)) st.hasThrow = true;
  if (Node.isIdentifier(node)) st.identifiers.push(node);
  if (Node.isCallExpression(node)) {
    walkCallNode(node, st);
    return;
  }
  for (const child of node.getChildren()) walkReachNode(child, st);
}

export function traverseReachable(fn: LocalFnNode, bindings: ReadonlyMap<string, FoldedLiteral>): ReachableTraversalResult {
  const st: ReachState = {
    scope: fn,
    bindings,
    localClosures: new Map(),
    visitedClosures: new Set(),
    calls: [],
    identifiers: [],
    hasThrow: false,
  };
  const body = fn.getBody();
  if (body) walkReachNode(body, st);
  return { calls: st.calls, hasThrow: st.hasThrow, identifiers: st.identifiers };
}

export function findTautologyLine(
  fn: LocalFnNode,
  seedBindings: ReadonlyMap<string, FoldedLiteral> = new Map()
): number | null {
  const bindings = collectTsLiteralBindings(fn, seedBindings);
  const { calls } = traverseReachable(fn, bindings);
  for (const call of calls) {
    if (isExpectTautology(call, bindings) || isNodeAssertTautology(call, bindings)) {
      return call.getStartLineNumber();
    }
  }
  return null;
}
