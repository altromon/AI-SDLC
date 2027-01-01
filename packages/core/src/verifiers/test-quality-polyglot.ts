/**
 * AI-SDLC: Gate 16 — Linear Polyglot Anti-Vacuous Test Structural Scanner (Python, Go, Rust, C#, Java)
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        TSK-099-01
 *
 * Pure static analysis: single-pass O(n) comment/string stripping, bounded literal folding,
 * zero code execution, zero dynamic regex construction from file content.
 */

import type { TestQualityLanguage, TestQualityViolationCode } from '../types/index.js';

export type PolyglotLanguage = Exclude<TestQualityLanguage, 'typescript' | 'javascript'>;

export interface TestQualityFinding {
  code: TestQualityViolationCode;
  line: number;
  testName: string;
}

export interface PolyglotAnalysis {
  testsAnalyzed: number;
  findings: TestQualityFinding[];
}

export interface FoldedLiteral {
  value: unknown;
}

export interface TestBlock {
  name: string;
  line: number;
  bodyLine: number;
  attrs: string;
  params: string;
  body: string;
}

export interface OpaqueSpan {
  end: number;
  kind: 'comment' | 'string';
}

export type AssertionKind = 'eq' | 'true' | 'false';

export interface AssertionSite {
  offset: number;
  kind: AssertionKind;
  args: string[];
}

interface BraceBlockSpec {
  name: string;
  start: number;
  open: number;
  attrs: string;
  params: string;
}

const MAX_FOLD_EXPR_LENGTH = 200;
const MAX_NOOP_STATEMENT_LENGTH = 200;

const GO_TEST_RE = /\bfunc\s+(Test\w*)\s*\(\s*\w+\s+\*testing\.T\s*\)\s*\{/g;
const MARKER_RE: Readonly<Record<'rust' | 'csharp' | 'java', RegExp>> = {
  rust: /#\[(?:\w+::)*test\b[^\]]*\]/g,
  csharp: /\[(?:Fact|Theory|Test|TestMethod|TestCase|DataTestMethod)\b[^\]]*\]/g,
  java: /@(?:Test|ParameterizedTest|RepeatedTest)\b(?:\s*\([^)]*\))?/g,
};
const SKIP_ATTR_RE = /\b(?:Skip|Ignore|Disabled|ignore)\b/;
const PRE_SKIP_RE = /@Disabled|@Ignore|\[Ignore\b|#\[ignore\]/;
const PY_DEF_RE = /^([ \t]*)(?:async[ \t]+)?def[ \t]+(test\w*)[ \t]*\(([^)]*)\)[^:\n]*:[ \t]*(.*)$/;
const PY_SKIP_RE = /@[\w.]*skip/;
const PY_EXCEPT_RE = /^([ \t]*)except\b[^\n]*:[ \t]*(.*)$/;
const PY_FINALLY_RE = /^[ \t]*finally[ \t]*:/;
const CATCH_RE = /\bcatch\b\s*(?:\([^)]*\))?\s*(?:when\s*\([^)]*\)\s*)?\{/g;
const FINALLY_RE = /\bfinally\s*\{/g;
const NOOP_STATEMENT_RE =
  /^(?:|pass|\.\.\.|continue|break|return|return\s+(?:None|nil|null|undefined)|void\s+\w+|(?:console|System\.out|System\.err|Console|fmt|log|logger|logging)\.\w+\s*\(.*\)|print!?\s*\(.*\)|e?println!\s*\(.*\)|e?print!\s*\(.*\)|\w+\.printStackTrace\s*\(\s*\))$/;
const ASSERTION_PRIMITIVE_RE =
  /\bassert\b|\b[Aa]ssert\w*\s*[.(!]|\bexpect(?:Error|Throws|Panic)?\s*\(|\bfail!?\s*\(|\bpanic!|\bunreachable!|\bpytest\.(?:raises|fail|warns)\b|\.should\b|\bshould\.|\.Should\w*\s*\(|\b\w+\.(?:Fatalf?|Errorf?|FailNow|Fail)\s*\(|\bThrows\w*\s*\(|\brequire\.\w+\s*\(/;
const ATTR_ASSERTION_RE = /should_panic|\bexpected\b|ExpectedException/;
const ASSERT_HEAD_RE = /\b(?:[Aa]ssert\w*|require|expect\w*|fail|panic)[\w.]*!?\s*\(/g;
const EXTERNAL_REF_RE = /[\w!]\s*\(|\w\s*(?:\.|::)\s*\w/;
const ASSERT_CALL_RE =
  /(?<!\w)((?:Assertions\.)?(?:assert_eq!|assert!|assertEquals?|assertSame|assertTrue|assertFalse)|(?:Assert|assert|require)\.(?:Equal|EqualValues|Same|Exactly|AreEqual|AreSame|True|False|IsTrue|IsFalse))\s*\(/g;
const PY_ASSERT_RE = /^[ \t]*assert[ \t]+([^\n]+)$/gm;
const ASSIGN_LINE_RE =
  /^[ \t]*(?:(?:final|const|let|var|val|mut|static|readonly)[ \t]+)*(?:[A-Za-z_][\w<>[\],.?*&]*[ \t]+)?(\w+)[ \t]*(?::=|=)(?!=)[ \t]*([^;\n]*?)[ \t]*;?[ \t]*$/gm;
const COMPOUND_ASSIGN_RE = /^[ \t]*(\w+)[ \t]*(?:[-+*/%]=|\+\+|--)/gm;
const BINARY_FOLD_RE = /^([^+\-*<>=!]+?)\s*(===|!==|==|!=|<=|>=|\+|-|\*|<|>)\s*(-?[^+\-*<>=!]+)$/;
const NUMERIC_RE = /^-?\d+(?:\.\d+)?$/;
const PLAIN_REFERENCE_RE = /^[A-Za-z_][\w.]*$/;
const NULLISH_WORDS = new Set(['null', 'None', 'nil', 'undefined', 'NULL']);

// ---------------------------------------------------------------------------
// Linear comment / string stripping
// ---------------------------------------------------------------------------

export function lineEnd(src: string, from: number): number {
  const nl = src.indexOf('\n', from);
  return nl === -1 ? src.length : nl;
}

export function matchCommentEnd(src: string, i: number, language: string): number {
  const c = src[i];
  if (language === 'python') return c === '#' ? lineEnd(src, i) : -1;
  if (c !== '/') return -1;
  if (src[i + 1] === '/') return lineEnd(src, i);
  if (src[i + 1] !== '*') return -1;
  const close = src.indexOf('*/', i + 2);
  return close === -1 ? src.length : close + 2;
}

export function scanQuotedEnd(src: string, from: number, quote: string): number {
  let j = from;
  while (j < src.length) {
    const ch = src[j];
    if (ch === '\\') j += 2;
    else if (ch === quote) return j + 1;
    else if (ch === '\n') return j;
    else j += 1;
  }
  return src.length;
}

export function scanVerbatimEnd(src: string, openIdx: number): number {
  let j = openIdx + 1;
  while (j < src.length) {
    const close = src.indexOf('"', j);
    if (close === -1) return src.length;
    if (src[close + 1] !== '"') return close + 1;
    j = close + 2;
  }
  return src.length;
}

export function isRustCharLiteral(src: string, i: number): boolean {
  return /^'(?:\\.[^'\n]{0,8}|[^\\'\n])'/.test(src.slice(i, i + 12));
}

export function isTripleQuoteStart(src: string, i: number, language: string, quote: string): boolean {
  if (!src.startsWith(quote.repeat(3), i)) return false;
  return language === 'python' || (quote === '"' && (language === 'java' || language === 'csharp'));
}

export function matchQuotedEnd(src: string, i: number, language: string, quote: string): number {
  if (isTripleQuoteStart(src, i, language, quote)) {
    const close = src.indexOf(quote.repeat(3), i + 3);
    return close === -1 ? src.length : close + 3;
  }
  if (language === 'csharp' && quote === '"' && src[i - 1] === '@') return scanVerbatimEnd(src, i);
  if (language === 'rust' && quote === "'" && !isRustCharLiteral(src, i)) return -1;
  return scanQuotedEnd(src, i + 1, quote);
}

export function matchStringEnd(src: string, i: number, language: string): number {
  const c = src[i];
  if (c === '`') {
    if (language !== 'go') return -1;
    const close = src.indexOf('`', i + 1);
    return close === -1 ? src.length : close + 1;
  }
  return c === '"' || c === "'" ? matchQuotedEnd(src, i, language, c) : -1;
}

export function matchOpaqueSpan(src: string, i: number, language: string): OpaqueSpan | null {
  const commentEnd = matchCommentEnd(src, i, language);
  if (commentEnd !== -1) return { end: commentEnd, kind: 'comment' };
  const stringEnd = matchStringEnd(src, i, language);
  return stringEnd === -1 ? null : { end: stringEnd, kind: 'string' };
}

export function blankSpan(text: string, kind: OpaqueSpan['kind']): string {
  const blank = text.replace(/[^\n]/g, ' ');
  if (kind === 'comment' || text.length < 2) return blank;
  return `"${blank.slice(1, -1)}"`;
}

export function stripCommentsAndStringsLinear(source: string, language: string): string {
  const out: string[] = [];
  let i = 0;
  while (i < source.length) {
    const span = matchOpaqueSpan(source, i, language);
    if (!span) {
      out.push(source[i]);
      i += 1;
    } else {
      out.push(blankSpan(source.slice(i, span.end), span.kind));
      i = span.end;
    }
  }
  return out.join('');
}

// ---------------------------------------------------------------------------
// Literal folding
// ---------------------------------------------------------------------------

export function isTruthy(value: unknown): boolean {
  return Boolean(value);
}

export function evaluateEqualityBinary(op: string, a: unknown, b: unknown): FoldedLiteral | null {
  if (op === '===') return { value: a === b };
  if (op === '!==') return { value: a !== b };
  if (op === '==') return typeof a === typeof b ? { value: a === b } : null;
  if (op === '!=') return typeof a === typeof b ? { value: a !== b } : null;
  return null;
}

export function evaluateNumericBinary(op: string, a: number, b: number): FoldedLiteral | null {
  if (op === '+') return { value: a + b };
  if (op === '-') return { value: a - b };
  if (op === '*') return { value: a * b };
  if (op === '/') return { value: a / b };
  if (op === '<') return { value: a < b };
  if (op === '>') return { value: a > b };
  if (op === '<=') return { value: a <= b };
  if (op === '>=') return { value: a >= b };
  return null;
}

export function evaluateLogicalBinary(op: string, a: unknown, b: unknown): FoldedLiteral | null {
  if (op === '&&') return { value: a && b };
  if (op === '||') return { value: a || b };
  return null;
}

export function evaluateBinaryLiteral(op: string, a: unknown, b: unknown): FoldedLiteral | null {
  const eq = evaluateEqualityBinary(op, a, b) ?? evaluateLogicalBinary(op, a, b);
  if (eq) return eq;
  if (op === '+' && typeof a === 'string' && typeof b === 'string') return { value: a + b };
  if (typeof a === 'number' && typeof b === 'number') return evaluateNumericBinary(op, a, b);
  return null;
}

export function stripOuterParens(expr: string): string {
  let t = expr.trim();
  while (t.startsWith('(') && t.endsWith(')') && findMatchingParen(t, 0) === t.length - 1) {
    t = t.slice(1, -1).trim();
  }
  return t;
}

export function foldAtom(t: string, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  if (t === 'true' || t === 'True') return { value: true };
  if (t === 'false' || t === 'False') return { value: false };
  if (NULLISH_WORDS.has(t)) return { value: null };
  if (NUMERIC_RE.test(t)) return { value: Number(t) };
  return bindings.get(t) ?? null;
}

export function foldUnary(t: string, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  const neg = /^(?:!|not\s+)(.+)$/.exec(t);
  if (neg) {
    const inner = foldPolyLiteral(neg[1], bindings);
    return inner ? { value: !isTruthy(inner.value) } : null;
  }
  const minus = /^-(.+)$/.exec(t);
  const operand = minus ? foldPolyLiteral(minus[1], bindings) : null;
  return operand && typeof operand.value === 'number' ? { value: -operand.value } : null;
}

export function foldBinary(t: string, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  const m = BINARY_FOLD_RE.exec(t);
  if (!m) return null;
  const left = foldAtom(m[1].trim(), bindings);
  const right = foldAtom(m[3].trim(), bindings);
  return left && right ? evaluateBinaryLiteral(m[2], left.value, right.value) : null;
}

export function foldPolyLiteral(expr: string, bindings: ReadonlyMap<string, FoldedLiteral>): FoldedLiteral | null {
  const t = stripOuterParens(expr);
  if (t.length === 0 || t.length > MAX_FOLD_EXPR_LENGTH) return null;
  return foldAtom(t, bindings) ?? foldUnary(t, bindings) ?? foldBinary(t, bindings);
}

export function collectAssignmentCounts(body: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const m of body.matchAll(ASSIGN_LINE_RE)) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  for (const m of body.matchAll(COMPOUND_ASSIGN_RE)) counts.set(m[1], (counts.get(m[1]) ?? 0) + 2);
  return counts;
}

export function collectLiteralBindings(body: string): Map<string, FoldedLiteral> {
  const counts = collectAssignmentCounts(body);
  const bindings = new Map<string, FoldedLiteral>();
  for (const m of body.matchAll(ASSIGN_LINE_RE)) {
    if (counts.get(m[1]) !== 1) continue;
    const folded = foldPolyLiteral(m[2], bindings);
    if (folded) bindings.set(m[1], folded);
  }
  return bindings;
}

// ---------------------------------------------------------------------------
// Bracket helpers
// ---------------------------------------------------------------------------

export function findMatchingBrace(text: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < text.length; i += 1) {
    const c = text[i];
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return text.length;
}

export function findMatchingParen(text: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < text.length; i += 1) {
    const c = text[i];
    if (c === '(') depth += 1;
    else if (c === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return text.length;
}

export function splitTopLevelArgs(text: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '(' || c === '[' || c === '{') depth += 1;
    else if (c === ')' || c === ']' || c === '}') depth -= 1;
    else if (c === ',' && depth === 0) {
      args.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  args.push(text.slice(start).trim());
  return args;
}

export function buildLineIndex(text: string): number[] {
  const index: number[] = [];
  let p = text.indexOf('\n');
  while (p !== -1) {
    index.push(p);
    p = text.indexOf('\n', p + 1);
  }
  return index;
}

export function lineAt(lineIndex: readonly number[], offset: number): number {
  let lo = 0;
  let hi = lineIndex.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (lineIndex[mid] < offset) lo = mid + 1;
    else hi = mid;
  }
  return lo + 1;
}

export function countNewlines(text: string): number {
  let count = 0;
  let p = text.indexOf('\n');
  while (p !== -1) {
    count += 1;
    p = text.indexOf('\n', p + 1);
  }
  return count;
}

export function lineInBlock(block: TestBlock, offset: number): number {
  return block.bodyLine + countNewlines(block.body.slice(0, Math.max(0, offset)));
}

// ---------------------------------------------------------------------------
// Test block extraction
// ---------------------------------------------------------------------------

export function lastCallName(header: string): string {
  let name = '';
  for (const m of header.matchAll(/(\w+)\s*\(/g)) name = m[1];
  return name || '<anonymous>';
}

export function lastParamsText(header: string): string {
  const m = /\(([^()]*)\)[^()]*$/.exec(header);
  return m ? m[1].trim() : '';
}

export function makeBraceBlock(stripped: string, lineIndex: readonly number[], spec: BraceBlockSpec): TestBlock {
  const close = findMatchingBrace(stripped, spec.open);
  return {
    name: spec.name,
    line: lineAt(lineIndex, spec.start),
    bodyLine: lineAt(lineIndex, spec.open),
    attrs: spec.attrs,
    params: spec.params,
    body: stripped.slice(spec.open + 1, close),
  };
}

export function extractGoBlocks(stripped: string, lineIndex: readonly number[]): TestBlock[] {
  const blocks: TestBlock[] = [];
  for (const m of stripped.matchAll(GO_TEST_RE)) {
    const start = m.index ?? 0;
    const open = start + m[0].length - 1;
    blocks.push(makeBraceBlock(stripped, lineIndex, { name: m[1], start, open, attrs: '', params: '' }));
  }
  return blocks;
}

export function isSkippedTest(stripped: string, markerStart: number, attrs: string): boolean {
  if (SKIP_ATTR_RE.test(attrs)) return true;
  const before = stripped.slice(Math.max(0, markerStart - 100), markerStart);
  const boundary = Math.max(before.lastIndexOf('}'), before.lastIndexOf(';'));
  return PRE_SKIP_RE.test(before.slice(boundary + 1));
}

export function extractMarkerBlocks(
  stripped: string,
  lineIndex: readonly number[],
  language: 'rust' | 'csharp' | 'java'
): TestBlock[] {
  const blocks: TestBlock[] = [];
  for (const m of stripped.matchAll(MARKER_RE[language])) {
    const start = m.index ?? 0;
    const markerEnd = start + m[0].length;
    const open = stripped.indexOf('{', markerEnd);
    if (open === -1) continue;
    const header = stripped.slice(markerEnd, open);
    const attrs = `${m[0]} ${header}`;
    if (header.includes(';') || isSkippedTest(stripped, start, attrs)) continue;
    const spec = { name: lastCallName(header), start, open, attrs, params: lastParamsText(header) };
    blocks.push(makeBraceBlock(stripped, lineIndex, spec));
  }
  return blocks;
}

export function indentOf(line: string): number {
  return line.length - line.trimStart().length;
}

export function pythonBlockEnd(lines: readonly string[], defIdx: number, indent: number): number {
  let j = defIdx + 1;
  while (j < lines.length && (lines[j].trim() === '' || indentOf(lines[j]) > indent)) j += 1;
  return j;
}

export function pythonDecorators(lines: readonly string[], defIdx: number): string {
  const out: string[] = [];
  for (let k = defIdx - 1; k >= 0 && lines[k].trimStart().startsWith('@'); k -= 1) out.push(lines[k]);
  return out.join('\n');
}

export function buildPythonTestBlock(
  lines: readonly string[],
  idx: number,
  match: RegExpExecArray,
  attrs: string
): { block: TestBlock; end: number } {
  const end = pythonBlockEnd(lines, idx, match[1].length);
  const inline = match[4].trim() === '' ? '' : `${match[4]}\n`;
  const block: TestBlock = {
    name: match[2],
    line: idx + 1,
    bodyLine: inline ? idx + 1 : idx + 2,
    attrs,
    params: match[3].replace(/\b(?:self|cls)\b,?/g, '').trim(),
    body: inline + lines.slice(idx + 1, end).join('\n'),
  };
  return { block, end };
}

export function extractPythonBlocks(stripped: string): TestBlock[] {
  const lines = stripped.split('\n');
  const blocks: TestBlock[] = [];
  for (let i = 0; i < lines.length; ) {
    const m = PY_DEF_RE.exec(lines[i]);
    const attrs = m ? pythonDecorators(lines, i) : '';
    if (!m || PY_SKIP_RE.test(attrs)) {
      i += 1;
      continue;
    }
    const { block, end } = buildPythonTestBlock(lines, i, m, attrs);
    blocks.push(block);
    i = end;
  }
  return blocks;
}

export function extractTestBlocks(stripped: string, language: PolyglotLanguage): TestBlock[] {
  if (language === 'python') return extractPythonBlocks(stripped);
  const lineIndex = buildLineIndex(stripped);
  return language === 'go' ? extractGoBlocks(stripped, lineIndex) : extractMarkerBlocks(stripped, lineIndex, language);
}

// ---------------------------------------------------------------------------
// Defect detectors
// ---------------------------------------------------------------------------

export function isBodyTrivial(body: string): boolean {
  return body.replace(/\bpass\b|\.\.\.|["'`;{}\s]/g, '') === '';
}

export function isNoopStatement(statement: string): boolean {
  const t = statement.trim();
  return t.length <= MAX_NOOP_STATEMENT_LENGTH && NOOP_STATEMENT_RE.test(t);
}

export function isNoopBlockText(inner: string): boolean {
  return !inner.includes('{') && inner.split(/[;\n]/).every(isNoopStatement);
}

export function findFinallyRanges(body: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const m of body.matchAll(FINALLY_RE)) {
    const open = (m.index ?? 0) + m[0].length - 1;
    ranges.push([open, findMatchingBrace(body, open)]);
  }
  return ranges;
}

export function findBraceSwallowOffset(body: string): number {
  const finallyRanges = findFinallyRanges(body);
  for (const m of body.matchAll(CATCH_RE)) {
    const start = m.index ?? 0;
    const open = start + m[0].length - 1;
    const inner = body.slice(open + 1, findMatchingBrace(body, open));
    const exempt = finallyRanges.some(([a, b]) => start > a && start < b);
    if (!exempt && isNoopBlockText(inner)) return start;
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

export function isNoopPythonHandler(lines: readonly string[], idx: number, match: RegExpExecArray): boolean {
  if (match[2].trim() !== '') return isNoopStatement(match[2]);
  const end = pythonBlockEnd(lines, idx, match[1].length);
  return lines.slice(idx + 1, end).filter((l) => l.trim() !== '').every(isNoopStatement);
}

export function findPythonSwallowOffset(body: string): number {
  const lines = body.split('\n');
  let offset = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const m = PY_EXCEPT_RE.exec(lines[i]);
    if (m && isNoopPythonHandler(lines, i, m) && !isPythonInFinally(lines, i)) return offset;
    offset += lines[i].length + 1;
  }
  return -1;
}

export function findSwallowedOffset(body: string, language: PolyglotLanguage): number {
  return language === 'python' ? findPythonSwallowOffset(body) : findBraceSwallowOffset(body);
}

export function classifyAssertionName(name: string): AssertionKind {
  if (/False$/.test(name)) return 'false';
  if (/True$|^assert!$/.test(name)) return 'true';
  return 'eq';
}

export function findCallAssertSites(body: string): AssertionSite[] {
  const sites: AssertionSite[] = [];
  for (const m of body.matchAll(ASSERT_CALL_RE)) {
    const offset = m.index ?? 0;
    const open = offset + m[0].length - 1;
    let args = splitTopLevelArgs(body.slice(open + 1, findMatchingParen(body, open)));
    if (/^(?:assert|require)\./.test(m[1]) && args.length > 1) args = args.slice(1);
    sites.push({ offset, kind: classifyAssertionName(m[1]), args });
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

export function isTautologicalAssertion(
  kind: AssertionKind,
  args: readonly string[],
  bindings: ReadonlyMap<string, FoldedLiteral>
): boolean {
  if (kind === 'eq') return args.length >= 2 && isTautologicalEquality(args[0], args[1], bindings);
  const folded = foldPolyLiteral(args[0] ?? '', bindings);
  if (!folded) return false;
  return kind === 'true' ? isTruthy(folded.value) : !isTruthy(folded.value);
}

export function findTautologyOffset(body: string): number {
  const bindings = collectLiteralBindings(body);
  const sites = [...findCallAssertSites(body), ...findStatementAssertSites(body)];
  const hit = sites.find((s) => isTautologicalAssertion(s.kind, s.args, bindings));
  return hit ? hit.offset : -1;
}

export function hasAssertionPrimitive(block: TestBlock): boolean {
  return ATTR_ASSERTION_RE.test(block.attrs) || ASSERTION_PRIMITIVE_RE.test(block.body);
}

export function hasNoSutCoupling(block: TestBlock): boolean {
  if (block.params.trim() !== '') return false;
  return !EXTERNAL_REF_RE.test(block.body.replace(ASSERT_HEAD_RE, '('));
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
  if (!hasAssertionPrimitive(block)) checks.push(['ASSERTIONLESS_TEST', 0]);
  else if (hasNoSutCoupling(block)) checks.push(['NO_SUT_COUPLING_TEST', 0]);
  return checks
    .filter(([, offset]) => offset >= 0)
    .map(([code, offset]) => toFinding(code, block, lineInBlock(block, offset)));
}

export function analyzePolyglotTestSource(content: string, language: PolyglotLanguage): PolyglotAnalysis {
  const stripped = stripCommentsAndStringsLinear(content, language);
  const blocks = extractTestBlocks(stripped, language);
  return { testsAnalyzed: blocks.length, findings: blocks.flatMap((b) => analyzeTestBlock(b, language)) };
}
