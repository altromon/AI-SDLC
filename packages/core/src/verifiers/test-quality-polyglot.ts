/**
 * AI-SDLC: Gate 16 — Linear Polyglot Anti-Vacuous Test Structural Scanner (Python, Go, Rust, C#, Java)
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        TSK-099-01
 *
 * Pure static analysis: single-pass O(n) comment/string tokenization, precedence-aware literal folding,
 * dead-code pruning, multi-DSL tautology & swallowed-exception auditing, and SUT coupling checks.
 */

import type { TestQualityViolationCode } from '../types/index.js';
import {
  bracketDepthDelta,
  collectLiteralBindings,
  findMatchingBrace,
  findMatchingParen,
  foldPolyLiteral,
  isTruthy,
  splitTopLevelArgs,
  stripCommentsAndStringsLinear,
} from './test-quality-polyglot-lexer.js';
import type { FoldedLiteral } from './test-quality-polyglot-lexer.js';
import {
  extractTestBlocks,
  indentOf,
  lineInBlock,
  pythonBlockEnd,
} from './test-quality-polyglot-blocks.js';
import type { PolyglotLanguage, TestBlock } from './test-quality-polyglot-blocks.js';

export * from './test-quality-polyglot-lexer.js';
export * from './test-quality-polyglot-blocks.js';

export interface TestQualityFinding {
  code: TestQualityViolationCode;
  line: number;
  testName: string;
}

export interface PolyglotAnalysis {
  testsAnalyzed: number;
  findings: TestQualityFinding[];
}

export type AssertionKind = 'eq' | 'neq' | 'true' | 'false' | 'gt' | 'gte' | 'lt' | 'lte' | 'null' | 'notNull';

export interface AssertionSite {
  offset: number;
  kind: AssertionKind;
  args: string[];
}

const MAX_NOOP_STATEMENT_LENGTH = 200;

const PY_EXCEPT_RE = /^([ \t]*)except\b[^\n]*:[ \t]*(.*)$/;
const PY_FINALLY_RE = /^[ \t]*finally[ \t]*:/;
const PY_DEAD_IF_RE = /^([ \t]*)(?:if|while)[ \t]+(?:False|0|None)[ \t]*:/;
const PY_TERMINATOR_RE = /^[ \t]*(?:return|raise)\b/;
const BRACE_DEAD_IF_RE = /\b(?:if|while)\s*\(?\s*false\s*\)?\s*\{/g;
const CATCH_RE = /\bcatch\b\s*(?:\([^)]*\))?\s*(?:when\s*\([^)]*\)\s*)?\{/g;
const FINALLY_RE = /\bfinally\s*\{/g;
const SIMPLE_VAL_PAT = `(?:[A-Za-z_]\\w*|-?\\d+(?:\\.\\d+)?|true|false|True|False|null|None|nil|undefined|"__STR_[0-9a-f]{8}__"|"__DYN__")`;
const NOOP_STATEMENT_RE = new RegExp(
  `^(?:|pass|\\.\\.\\.|continue|break|return|return\\s+(?:None|nil|null|undefined|true|false|True|False|\\d+)|void\\s+\\w+|_\\s*=\\s*${SIMPLE_VAL_PAT}|(?:var|val|final|let|const|[A-Z]\\w*)\\s+\\w+\\s*=\\s*${SIMPLE_VAL_PAT}|if\\s+[^:\\n]+:\\s*(?:pass|\\.\\.\\.)|(?:console|System\\.out|System\\.err|Console|fmt|log|logger|logging)\\.\\w+\\s*\\(.*\\)|print!?\\s*\\(.*\\)|e?println!\\s*\\(.*\\)|e?print!\\s*\\(.*\\)|\\w+\\.printStackTrace\\s*\\(\\s*\\))$`
);
const ASSERTION_PRIMITIVE_RE =
  /\bassert\b|\b[Aa]ssert\w*\s*[.(!]|\bexpect(?:Error|Throws|Panic)?\s*\(|\bfail!?\s*\(|\bpanic!|\bunreachable!|\bpytest\.(?:raises|fail|warns)\b|\.should\b|\bshould\.|\.Should\w*\s*\(|\b\w+\.(?:Fatalf?|Errorf?|FailNow|Fail)\s*\(|\bThrows\w*\s*\(|\brequire\.\w+\s*\(/;
const ATTR_ASSERTION_RE = /should_panic|\bexpected\s*=|ExpectedException/;
const ASSERT_HEAD_RE =
  /\b(?:(?:Assertions|Assert|assert|require|self)\.)?(?:[Aa]ssert\w*|require|expect\w*|fail|panic)[\w.]*!?\s*\(/g;
const EXTERNAL_REF_RE = /[\w!]\s*\(|\w\s*(?:\.|::)\s*\w/;
const ASSERT_CALL_RE =
  /(?<!\w)((?:Assertions\.|self\.)?(?:assert_eq!|assert_ne!|assert!|assertEquals?|assertNotEquals?|assertSame|assertNotSame|assertTrue|assertFalse|assertIsNone|assertIsNotNone|assertNull|assertNotNull|assertGreater(?:Equal)?|assertLess(?:Equal)?)|(?:Assert|assert|require)\.(?:Equal|EqualValues|Same|Exactly|AreEqual|AreSame|NotEqual|AreNotEqual|True|False|IsTrue|IsFalse|Greater|GreaterOrEqual|Less|LessOrEqual|Nil|NotNil|Null|NotNull))\s*\(/g;
const PY_ASSERT_RE = /^[ \t]*assert[ \t]+([^\n]+)$/gm;
const PLAIN_REFERENCE_RE = /^[A-Za-z_][\w.]*$/;
const STR_TOKEN_RE = /^"__STR_[0-9a-f]{8}__"$/;
const GO_ASSERT_NEW_RE = /\b(assert|require)\s*:?=\s*(?:assert|require)\.New\s*\(/;
const GO_TESTING_HANDLE_RE = /^[A-Za-z_]\w*(?:\.T\(\s*\))?$/;

const FLUENT_MATCHER_RE =
  /\.Should\s*\(\s*\)\.(Be|BeEquivalentTo|NotBe|BeTrue|BeFalse|BeGreaterThan|BeLessThan|BeNull|NotBeNull)\s*\(/g;
const NUNIT_THAT_RE = /\bAssert\.That\s*\(/g;
const ASSERTJ_RE = /\bassertThat\s*\(/g;
const ASSERTJ_CHAIN_RE =
  /^\s*\.(isEqualTo|isSameAs|isNotEqualTo|isTrue|isFalse|isNull|isNotNull|isGreaterThan|isLessThan)\s*\(/;

const PY_MOCK_ASSIGN_RE = /\b(\w+)\s*=\s*(?:MagicMock|Mock|AsyncMock|patch)\s*\(/g;
const STDLIB_STRIP_RE: Readonly<Record<PolyglotLanguage, RegExp>> = {
  python:
    /\b(?:len|str|int|float|bool|list|dict|set|tuple|range|sum|min|max|abs|round|sorted|reversed|enumerate|zip|map|filter|any|all|isinstance|type|repr|print|MagicMock|Mock|AsyncMock)\s*\(/g,
  go: /\b(?:t\.(?:Logf?|Fatalf?|Errorf?|FailNow|Fail|Helper|Parallel|Cleanup|TempDir|Setenv)|len|cap|make|new|append|copy|delete|close|min|max|string|int|fmt\.\w+)\s*\(/g,
  rust: /\b(?:vec!|format!|e?println!|e?print!|dbg!|String::(?:from|new)|Vec::new|HashMap::new|Some|Ok|Err)\s*[([!]|(?<=[)\]"'])\.(?:len|is_empty|clone|to_string|as_str|iter|collect|unwrap|count|chars|bytes)\s*\(\s*\)/g,
  csharp:
    /\b(?:Enumerable\.\w+|Math\.\w+|Console\.\w+|Array\.\w+|string\.\w+|String\.\w+)\s*\(|(?<=[)\]"'])\.(?:Count|Length|ToList|Any)\s*(?:\(\s*\))?|\.Should\s*\(\s*\)\.\w+\s*\(|\bIs\.(?:Not\.)?\w+\s*\(/g,
  java: /\b(?:List|Set|Map|Arrays|Collections|Objects|Math|String|Integer|Optional|System)\.\w+\s*\(|(?<=[)\]"'])\.(?:size|length|isEmpty|toString|stream)\s*\(\s*\)|\.(?:isEqualTo|isNotEqualTo|isSameAs|isTrue|isFalse|isNull|isNotNull|isGreaterThan|isLessThan)\s*\(/g,
};

// ---------------------------------------------------------------------------
// Dead-code pruning (POB-03)
// ---------------------------------------------------------------------------

export function stripPythonDeadCode(body: string): string {
  const lines = body.split('\n');
  const firstNonEmpty = lines.find((l) => l.trim() !== '');
  const baseIndent = firstNonEmpty ? indentOf(firstNonEmpty) : 0;
  const out: string[] = [];
  for (let i = 0; i < lines.length; ) {
    const deadIf = PY_DEAD_IF_RE.exec(lines[i]);
    if (deadIf) {
      const end = pythonBlockEnd(lines, i, deadIf[1].length);
      for (let k = i; k < end; k += 1) out.push('');
      i = end;
      continue;
    }
    out.push(lines[i]);
    if (lines[i].trim() !== '' && indentOf(lines[i]) <= baseIndent && PY_TERMINATOR_RE.test(lines[i])) {
      while (out.length < lines.length) out.push('');
      break;
    }
    i += 1;
  }
  return out.join('\n');
}

export function findStatementEnd(body: string, from: number): number {
  let depth = 0;
  for (let i = from; i < body.length; i += 1) {
    depth += bracketDepthDelta(body[i]);
    if (depth <= 0 && (body[i] === ';' || body[i] === '\n')) return i + 1;
  }
  return body.length;
}

export function stripPostReturnBraceCode(body: string): string {
  let depth = 0;
  for (let i = 0; i < body.length; i += 1) {
    depth += bracketDepthDelta(body[i]);
    if (depth !== 0 || body[i] !== 'r') continue;
    const isReturn = /^return(?![\w])/.test(body.slice(i, i + 7)) && (i === 0 || !/\w/.test(body[i - 1]));
    if (!isReturn) continue;
    const stmtEnd = findStatementEnd(body, i + 6);
    return body.slice(0, stmtEnd) + body.slice(stmtEnd).replace(/[^\n]/g, ' ');
  }
  return body;
}

export function stripBraceDeadCode(body: string): string {
  let out = body;
  for (const m of body.matchAll(BRACE_DEAD_IF_RE)) {
    const start = m.index ?? 0;
    const open = start + m[0].length - 1;
    const close = findMatchingBrace(body, open);
    const segment = body.slice(start, close + 1);
    const blank = segment.replace(/[^\n]/g, ' ');
    out = out.slice(0, start) + blank + out.slice(close + 1);
  }
  return stripPostReturnBraceCode(out);
}

export function stripDeadCode(body: string, language: PolyglotLanguage): string {
  return language === 'python' ? stripPythonDeadCode(body) : stripBraceDeadCode(body);
}

// ---------------------------------------------------------------------------
// Trivial & swallowed-exception detectors (POB-04)
// ---------------------------------------------------------------------------

export function isBodyTrivial(body: string): boolean {
  return body.replace(/"__STR_[0-9a-f]{8}__"|\bpass\b|\.\.\.|["'`;{}\s]/g, '') === '';
}

export function isNoopStatement(statement: string): boolean {
  const t = statement.trim();
  return t.length <= MAX_NOOP_STATEMENT_LENGTH && NOOP_STATEMENT_RE.test(t);
}

export function stripEmptyControlBlocks(inner: string): string {
  let cur = inner;
  let prev = '';
  while (cur !== prev) {
    prev = cur;
    cur = cur.replace(/\bif\s*\([^)]*\)\s*\{([^{}]*)\}/g, (_m, body: string) =>
      body.split(/[;\n]/).every(isNoopStatement) ? '' : _m
    );
  }
  return cur;
}

export function isNoopBlockText(inner: string): boolean {
  const cleaned = stripEmptyControlBlocks(inner);
  return !cleaned.includes('{') && cleaned.split(/[;\n]/).every(isNoopStatement);
}

export function findFinallyRanges(body: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const m of body.matchAll(FINALLY_RE)) {
    const open = (m.index ?? 0) + m[0].length - 1;
    ranges.push([open, findMatchingBrace(body, open)]);
  }
  return ranges;
}

export function findMatchingOpenBrace(text: string, closeIdx: number): number {
  let depth = 0;
  for (let i = closeIdx; i >= 0; i -= 1) {
    if (text[i] === '}') depth += 1;
    else if (text[i] === '{') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function findPrecedingTryBody(body: string, catchStart: number): string {
  let close = catchStart - 1;
  while (close >= 0 && /\s/.test(body[close])) close -= 1;
  if (close < 0 || body[close] !== '}') return '';
  const open = findMatchingOpenBrace(body, close);
  return open === -1 ? '' : body.slice(open + 1, close);
}

export function findBraceSwallowOffset(body: string): number {
  const finallyRanges = findFinallyRanges(body);
  for (const m of body.matchAll(CATCH_RE)) {
    const start = m.index ?? 0;
    const open = start + m[0].length - 1;
    const inner = body.slice(open + 1, findMatchingBrace(body, open));
    const inFinally = finallyRanges.some(([a, b]) => start > a && start < b);
    const tryHasAssert = inFinally && ASSERTION_PRIMITIVE_RE.test(findPrecedingTryBody(body, start));
    if ((!inFinally || tryHasAssert) && isNoopBlockText(inner)) return start;
  }
  return -1;
}

export function isPythonInFinally(lines: readonly string[], idx: number): boolean {
  let current = indentOf(lines[idx]);
  for (let j = idx - 1; j >= 0; j -= 1) {
    if (lines[j].trim() === '') continue;
    const ind = indentOf(lines[j]);
    if (ind >= current) continue;
    if (PY_FINALLY_RE.test(lines[j])) return true;
    current = ind;
  }
  return false;
}

export function isNoopPythonLine(line: string): boolean {
  const t = line.trim();
  if (/^if[ \t]+[^:\n]+:[ \t]*$/.test(t)) return true;
  return isNoopStatement(t);
}

export function isNoopPythonHandler(lines: readonly string[], idx: number, match: RegExpExecArray): boolean {
  if (match[2].trim() !== '') return isNoopStatement(match[2]);
  const end = pythonBlockEnd(lines, idx, match[1].length);
  const bodyLines = lines.slice(idx + 1, end).filter((l) => l.trim() !== '');
  return bodyLines.length === 0 || bodyLines.every(isNoopPythonLine);
}

export function findPythonTryBody(lines: readonly string[], exceptIdx: number): string {
  const targetIndent = indentOf(lines[exceptIdx]);
  for (let j = exceptIdx - 1; j >= 0; j -= 1) {
    if (lines[j].trim() === '') continue;
    const ind = indentOf(lines[j]);
    if (ind < targetIndent) return '';
    if (ind === targetIndent && /^[ \t]*try[ \t]*:/.test(lines[j])) {
      return lines.slice(j + 1, exceptIdx).join('\n');
    }
  }
  return '';
}

export function findPythonSwallowOffset(body: string): number {
  const lines = body.split('\n');
  let offset = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const m = PY_EXCEPT_RE.exec(lines[i]);
    if (m && isNoopPythonHandler(lines, i, m)) {
      const inFinally = isPythonInFinally(lines, i);
      const tryHasAssert = inFinally && ASSERTION_PRIMITIVE_RE.test(findPythonTryBody(lines, i));
      if (!inFinally || tryHasAssert) return offset;
    }
    offset += lines[i].length + 1;
  }
  return -1;
}

export function findSwallowedOffset(body: string, language: PolyglotLanguage): number {
  return language === 'python' ? findPythonSwallowOffset(body) : findBraceSwallowOffset(body);
}

// ---------------------------------------------------------------------------
// Tautology & Multi-DSL Assertion Extraction (POB-06)
// ---------------------------------------------------------------------------

const ASSERTION_NAME_RULES: ReadonlyArray<[RegExp, AssertionKind]> = [
  [/(?:NotEqual|NotEquals|AreNotEqual|NotSame|assert_ne!)$/, 'neq'],
  [/(?:GreaterOrEqual|GreaterEqual)$/, 'gte'],
  [/Greater$/, 'gt'],
  [/(?:LessOrEqual|LessEqual)$/, 'lte'],
  [/Less$/, 'lt'],
  [/Not(?:None|Null|Nil)$/, 'notNull'],
  [/(?:IsNone|Null|Nil)$/, 'null'],
  [/False$/, 'false'],
  [/True$|^assert!$/, 'true'],
];

export function classifyAssertionName(name: string): AssertionKind {
  for (const [re, kind] of ASSERTION_NAME_RULES) {
    if (re.test(name)) return kind;
  }
  return 'eq';
}

export function shouldStripGoTestingArg(
  callee: string,
  args: readonly string[],
  body: string,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean {
  if (!/^(?:assert|require)\./.test(callee) || args.length <= 1) return false;
  const receiver = callee.split('.')[0];
  const bound = GO_ASSERT_NEW_RE.exec(body);
  if (bound && bound[1] === receiver) return false;
  const first = args[0].trim();
  if (!GO_TESTING_HANDLE_RE.test(first)) return false;
  return foldPolyLiteral(first, bindings) === null;
}

export function findCallAssertSites(body: string, bindings: ReadonlyMap<string, FoldedLiteral> = new Map()): AssertionSite[] {
  const sites: AssertionSite[] = [];
  for (const m of body.matchAll(ASSERT_CALL_RE)) {
    const offset = m.index ?? 0;
    const open = offset + m[0].length - 1;
    let args = splitTopLevelArgs(body.slice(open + 1, findMatchingParen(body, open)));
    if (shouldStripGoTestingArg(m[1], args, body, bindings)) args = args.slice(1);
    const kind = classifyAssertionName(m[1]);
    sites.push({ offset, kind, args });
    if ((kind === 'eq' || kind === 'neq') && args.length === 3 && STR_TOKEN_RE.test(args[0])) {
      sites.push({ offset, kind, args: [args[1], args[2]] });
    }
  }
  return sites;
}

export function findStatementAssertSites(body: string): AssertionSite[] {
  const sites: AssertionSite[] = [];
  for (const m of body.matchAll(PY_ASSERT_RE)) {
    const expr = splitTopLevelArgs(m[1])[0] ?? '';
    const eq = /^(.+?)\s*==\s*(.+)$/.exec(expr);
    const args = eq ? [eq[1], eq[2]] : [expr];
    sites.push({ offset: m.index ?? 0, kind: eq ? 'eq' : 'true', args });
  }
  return sites;
}

const DSL_MATCHER_KINDS: Readonly<Record<string, AssertionKind>> = {
  NotBe: 'neq',
  isNotEqualTo: 'neq',
  BeTrue: 'true',
  isTrue: 'true',
  BeFalse: 'false',
  isFalse: 'false',
  BeGreaterThan: 'gt',
  isGreaterThan: 'gt',
  BeLessThan: 'lt',
  isLessThan: 'lt',
  BeNull: 'null',
  isNull: 'null',
  NotBeNull: 'notNull',
  isNotNull: 'notNull',
};

export function reverseBracketDelta(ch: string): number {
  if (ch === ')' || ch === ']' || ch === '}') return 1;
  return ch === '(' || ch === '[' || ch === '{' ? -1 : 0;
}

export function extractLeftOperandBefore(body: string, dotIdx: number): string {
  let i = dotIdx - 1;
  while (i >= 0 && /[ \t]/.test(body[i])) i -= 1;
  const end = i + 1;
  let depth = 0;
  while (i >= 0) {
    const ch = body[i];
    const delta = reverseBracketDelta(ch);
    if (delta === -1 && depth === 0) break;
    if (delta !== 0) depth += delta;
    else if (depth === 0 && /[;\n,=]/.test(ch)) break;
    i -= 1;
  }
  return body.slice(i + 1, end).trim();
}

export function classifyDslMatcher(name: string): AssertionKind {
  return DSL_MATCHER_KINDS[name] ?? 'eq';
}

export function findFluentAssertSites(body: string): AssertionSite[] {
  const sites: AssertionSite[] = [];
  for (const m of body.matchAll(FLUENT_MATCHER_RE)) {
    const offset = m.index ?? 0;
    const open = offset + m[0].length - 1;
    const expected = splitTopLevelArgs(body.slice(open + 1, findMatchingParen(body, open)))[0] ?? '';
    const actual = extractLeftOperandBefore(body, offset);
    const kind = classifyDslMatcher(m[1]);
    sites.push({ offset, kind, args: expected ? [actual, expected] : [actual] });
  }
  return sites;
}

const NUNIT_UNARY_CONSTRAINTS: Readonly<Record<string, AssertionKind>> = {
  'Is.True': 'true',
  'Is.False': 'false',
  'Is.Null': 'null',
};

const NUNIT_BINARY_CONSTRAINTS: Readonly<Record<string, [AssertionKind, AssertionKind]>> = {
  EqualTo: ['eq', 'neq'],
  SameAs: ['eq', 'neq'],
  GreaterThan: ['gt', 'lte'],
  LessThan: ['lt', 'gte'],
};

export function parseNUnitConstraint(actual: string, constraint: string): { kind: AssertionKind; args: string[] } | null {
  const c = constraint.trim();
  const unary = NUNIT_UNARY_CONSTRAINTS[c];
  if (unary) return { kind: unary, args: [actual] };
  const m = /^Is\.(Not\.)?(EqualTo|SameAs|GreaterThan|LessThan)\s*\((.*)\)$/.exec(c);
  if (!m) return null;
  const pair = NUNIT_BINARY_CONSTRAINTS[m[2]];
  return { kind: m[1] ? pair[1] : pair[0], args: [actual, m[3].trim()] };
}

export function findNUnitThatSites(body: string): AssertionSite[] {
  const sites: AssertionSite[] = [];
  for (const m of body.matchAll(NUNIT_THAT_RE)) {
    const offset = m.index ?? 0;
    const open = offset + m[0].length - 1;
    const args = splitTopLevelArgs(body.slice(open + 1, findMatchingParen(body, open)));
    if (args.length < 2) continue;
    const parsed = parseNUnitConstraint(args[0], args[1]);
    if (parsed) sites.push({ offset, ...parsed });
  }
  return sites;
}

export function findAssertJSites(body: string): AssertionSite[] {
  const sites: AssertionSite[] = [];
  for (const m of body.matchAll(ASSERTJ_RE)) {
    const offset = m.index ?? 0;
    const open = offset + m[0].length - 1;
    const close = findMatchingParen(body, open);
    const actual = body.slice(open + 1, close).trim();
    const tail = body.slice(close + 1);
    const chain = ASSERTJ_CHAIN_RE.exec(tail);
    if (!chain) continue;
    const argOpen = close + 1 + chain[0].length - 1;
    const expected = splitTopLevelArgs(body.slice(argOpen + 1, findMatchingParen(body, argOpen)))[0] ?? '';
    const kind = classifyDslMatcher(chain[1]);
    sites.push({ offset, kind, args: expected ? [actual, expected] : [actual] });
  }
  return sites;
}

export function isSelfComparison(a: string, b: string): boolean {
  const left = a.replace(/\s+/g, '');
  return left.length > 0 && left === b.replace(/\s+/g, '') && PLAIN_REFERENCE_RE.test(left);
}

export function isTautologicalEquality(
  a: string,
  b: string,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean {
  const left = foldPolyLiteral(a, bindings);
  const right = foldPolyLiteral(b, bindings);
  if (left && right) return left.value === right.value;
  return isSelfComparison(a, b);
}

export function evaluateNumericComparisonKind(kind: AssertionKind, a: unknown, b: unknown): boolean {
  if (typeof a !== 'number' || typeof b !== 'number') return false;
  if (kind === 'gt') return a > b;
  if (kind === 'gte') return a >= b;
  if (kind === 'lt') return a < b;
  return kind === 'lte' ? a <= b : false;
}

const NUMERIC_CMP_KINDS = new Set<AssertionKind>(['gt', 'gte', 'lt', 'lte']);

export function isBinaryTautology(
  kind: AssertionKind,
  args: readonly string[],
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean {
  if (kind === 'eq') return args.length >= 2 && isTautologicalEquality(args[0], args[1], bindings);
  const l = args[0] ? foldPolyLiteral(args[0], bindings) : null;
  const r = args[1] ? foldPolyLiteral(args[1], bindings) : null;
  if (!l || !r) return false;
  if (kind === 'neq') return l.value !== r.value;
  return evaluateNumericComparisonKind(kind, l.value, r.value);
}

export function isUnaryTautology(
  kind: AssertionKind,
  arg: string,
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean {
  const folded = foldPolyLiteral(arg, bindings);
  if (!folded) return false;
  if (kind === 'null') return folded.value === null;
  if (kind === 'notNull') return folded.value !== null;
  return kind === 'true' ? isTruthy(folded.value) : !isTruthy(folded.value);
}

export function isTautologicalAssertion(
  kind: AssertionKind,
  args: readonly string[],
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean {
  if (kind === 'eq' || kind === 'neq' || NUMERIC_CMP_KINDS.has(kind)) {
    return isBinaryTautology(kind, args, bindings);
  }
  return isUnaryTautology(kind, args[0] ?? '', bindings);
}

export function findTautologyOffset(body: string): number {
  const bindings = collectLiteralBindings(body);
  const sites = [
    ...findCallAssertSites(body, bindings),
    ...findStatementAssertSites(body),
    ...findFluentAssertSites(body),
    ...findNUnitThatSites(body),
    ...findAssertJSites(body),
  ];
  const hit = sites.find((s) => isTautologicalAssertion(s.kind, s.args, bindings));
  return hit ? hit.offset : -1;
}

// ---------------------------------------------------------------------------
// Assertion primitive & SUT coupling (POB-07)
// ---------------------------------------------------------------------------

export function hasAssertionPrimitive(block: TestBlock, language: PolyglotLanguage = 'java'): boolean {
  if (ATTR_ASSERTION_RE.test(block.attrs)) return true;
  const liveBody = stripDeadCode(block.body, language);
  return ASSERTION_PRIMITIVE_RE.test(liveBody);
}

export function stripPythonLocalMocks(body: string): string {
  const mockVars = new Set<string>();
  for (const m of body.matchAll(PY_MOCK_ASSIGN_RE)) mockVars.add(m[1]);
  if (mockVars.size === 0) return body;
  return body.replace(/\b([A-Za-z_]\w*)\b(\s*(?:\(|\.[A-Za-z_]\w*))/g, (full, name: string) =>
    mockVars.has(name) ? ' ' : full
  );
}

const KEYWORD_CALL_RE = /\b(?:if|elif|while|for|switch|return|assert|not|and|or|yield|await|catch|when|in)\s*\(/g;

export function hasNoSutCoupling(block: TestBlock, language: PolyglotLanguage = 'java'): boolean {
  if (block.params.trim() !== '') return false;
  let cleaned = block.body.replace(ASSERT_HEAD_RE, ' ');
  if (language === 'python') cleaned = stripPythonLocalMocks(cleaned);
  cleaned = cleaned.replace(STDLIB_STRIP_RE[language], ' ').replace(KEYWORD_CALL_RE, ' ');
  return !EXTERNAL_REF_RE.test(cleaned);
}

export function toFinding(code: TestQualityViolationCode, block: TestBlock, line: number): TestQualityFinding {
  return { code, line, testName: block.name };
}

export function analyzeTestBlock(block: TestBlock, language: PolyglotLanguage): TestQualityFinding[] {
  if (isBodyTrivial(block.body)) return [toFinding('TRIVIAL_EMPTY_TEST', block, block.bodyLine)];
  const checks: Array<[TestQualityViolationCode, number]> = [
    ['SWALLOWED_EXCEPTION', findSwallowedOffset(block.body, language)],
    ['TAUTOLOGICAL_ASSERTION', findTautologyOffset(block.body)],
  ];
  if (!hasAssertionPrimitive(block, language)) checks.push(['ASSERTIONLESS_TEST', 0]);
  else if (hasNoSutCoupling(block, language)) checks.push(['NO_SUT_COUPLING_TEST', 0]);
  return checks
    .filter(([, offset]) => offset >= 0)
    .map(([code, offset]) => toFinding(code, block, lineInBlock(block, offset)));
}

export function analyzePolyglotTestSource(content: string, language: PolyglotLanguage): PolyglotAnalysis {
  const stripped = stripCommentsAndStringsLinear(content, language);
  const blocks = extractTestBlocks(stripped, language);
  return { testsAnalyzed: blocks.length, findings: blocks.flatMap((b) => analyzeTestBlock(b, language)) };
}
