/**
 * AI-SDLC: Gate 16 — Polyglot Lexer, Bracket Helpers & Multi-Op Literal Folder
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        TSK-099-01
 *
 * Pure static analysis: O(n) single-pass comment/string tokenization preserving string
 * literal equality via one-way FNV-1a hashes, Rust raw strings, C# verbatim-interpolated
 * strings, and bounded precedence-aware literal folding.
 */

export interface FoldedLiteral {
  value: unknown;
}

export interface OpaqueSpan {
  end: number;
  kind: 'comment' | 'string';
}

const MAX_FOLD_EXPR_LENGTH = 200;
const MAX_FOLD_DEPTH = 16;

const ASSIGN_LINE_RE =
  /^[ \t]*(?:(?:final|const|let|var|val|mut|static|readonly)[ \t]+)*(?:[A-Za-z_][\w<>[\],.?*&]*[ \t]+)?(\w+)[ \t]*(?::=|=)(?!=)[ \t]*([^;\n]*?)[ \t]*;?[ \t]*$/gm;
const COMPOUND_ASSIGN_RE = /^[ \t]*(\w+)[ \t]*(?:[-+*/%]=|\+\+|--)/gm;
const NUMERIC_RE = /^-?\d+(?:\.\d+)?$/;
const STR_TOKEN_RE = /^"__STR_[0-9a-f]{8}__"$/;
const NULLISH_WORDS = new Set(['null', 'None', 'nil', 'undefined', 'NULL']);

const OP_LEVELS: ReadonlyArray<readonly string[]> = [
  ['||', '&&', ' or ', ' and '],
  ['===', '!==', '==', '!=', '<=', '>=', '<', '>'],
  ['+', '-'],
  ['*', '/'],
];

// ---------------------------------------------------------------------------
// Linear comment / string stripping & one-way string hashing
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

export function rustRawPrefixEnd(src: string, i: number): number {
  if (i > 0 && /\w/.test(src[i - 1])) return -1;
  if (src[i] === 'b' && src[i + 1] === 'r') return i + 2;
  return src[i] === 'r' ? i + 1 : -1;
}

export function scanRustRawStringEnd(src: string, i: number): number {
  let j = rustRawPrefixEnd(src, i);
  if (j === -1) return -1;
  let hashes = 0;
  while (j < src.length && src[j] === '#') {
    hashes += 1;
    j += 1;
  }
  if (src[j] !== '"') return -1;
  const closer = `"${'#'.repeat(hashes)}`;
  const close = src.indexOf(closer, j + 1);
  return close === -1 ? src.length : close + closer.length;
}

export function isRustCharLiteral(src: string, i: number): boolean {
  return /^'(?:\\.[^'\n]{0,8}|[^\\'\n])'/.test(src.slice(i, i + 12));
}

export function isTripleQuoteStart(src: string, i: number, language: string, quote: string): boolean {
  if (!src.startsWith(quote.repeat(3), i)) return false;
  return language === 'python' || (quote === '"' && (language === 'java' || language === 'csharp'));
}

export function isCSharpVerbatimPrefix(src: string, quoteIdx: number): boolean {
  if (quoteIdx <= 0) return false;
  return src[quoteIdx - 1] === '@' || (src[quoteIdx - 1] === '$' && src[quoteIdx - 2] === '@');
}

export function matchQuotedEnd(src: string, i: number, language: string, quote: string): number {
  if (isTripleQuoteStart(src, i, language, quote)) {
    const close = src.indexOf(quote.repeat(3), i + 3);
    return close === -1 ? src.length : close + 3;
  }
  if (language === 'csharp' && quote === '"' && isCSharpVerbatimPrefix(src, i)) {
    return scanVerbatimEnd(src, i);
  }
  if (language === 'rust' && quote === "'" && !isRustCharLiteral(src, i)) return -1;
  return scanQuotedEnd(src, i + 1, quote);
}

export function matchPythonPrefixedString(src: string, i: number): number {
  if (i > 0 && /\w/.test(src[i - 1])) return -1;
  const m = /^[rRbBuUfF]{1,2}(['"])/.exec(src.slice(i, i + 4));
  if (!m) return -1;
  const quoteIdx = i + m[0].length - 1;
  return matchQuotedEnd(src, quoteIdx, 'python', m[1]);
}

export function matchCSharpPrefixedString(src: string, i: number): number {
  const m = /^(?:@\$|\$@|@|\$)"/.exec(src.slice(i, i + 3));
  if (!m) return -1;
  const quoteIdx = i + m[0].length - 1;
  if (m[0].includes('@')) return scanVerbatimEnd(src, quoteIdx);
  return matchQuotedEnd(src, quoteIdx, 'csharp', '"');
}

export function matchPrefixedStringByLang(src: string, i: number, language: string): number {
  if (language === 'rust') return scanRustRawStringEnd(src, i);
  if (language === 'python') return matchPythonPrefixedString(src, i);
  if (language === 'csharp') return matchCSharpPrefixedString(src, i);
  return -1;
}

export function matchStringEnd(src: string, i: number, language: string): number {
  const prefixed = matchPrefixedStringByLang(src, i, language);
  if (prefixed !== -1) return prefixed;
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

export function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function unquoteStringBody(raw: string): string {
  const rustRaw = /^b?r(#*)"([\s\S]*)"\1$/.exec(raw);
  if (rustRaw) return rustRaw[2];
  const stripped = raw.replace(/^(?:[rRbBuUfF]{1,2}|@\$|\$@|@|\$)(?=['"])/, '');
  if (stripped.length >= 6 && (stripped.startsWith('"""') || stripped.startsWith("'''"))) {
    return stripped.slice(3, -3);
  }
  return stripped.length >= 2 ? stripped.slice(1, -1) : stripped;
}

export function isInterpolatedString(source: string, start: number, raw: string, language: string): boolean {
  if (!raw.includes('{')) return false;
  const lead = source.slice(Math.max(0, start - 2), start) + raw.slice(0, 3);
  if (language === 'python') return /[fF][rRbBuU]?['"]/.test(lead);
  return language === 'csharp' && /\$@?"/.test(lead);
}

export function tokenizeStringSpan(source: string, start: number, end: number, language: string): string {
  const raw = source.slice(start, end);
  const newlines = '\n'.repeat(countNewlines(raw));
  if (raw.length < 2) return blankSpan(raw, 'string');
  if (isInterpolatedString(source, start, raw, language)) return `"__DYN__"${newlines}`;
  const hash = fnv1aHex(unquoteStringBody(raw));
  return `"__STR_${hash}__"${newlines}`;
}

export function stripCommentsAndStringsLinear(source: string, language: string): string {
  const out: string[] = [];
  let i = 0;
  while (i < source.length) {
    const span = matchOpaqueSpan(source, i, language);
    if (!span) {
      out.push(source[i]);
      i += 1;
    } else if (span.kind === 'comment') {
      out.push(blankSpan(source.slice(i, span.end), 'comment'));
      i = span.end;
    } else {
      out.push(tokenizeStringSpan(source, i, span.end, language));
      i = span.end;
    }
  }
  return out.join('');
}

// ---------------------------------------------------------------------------
// Bracket & line helpers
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

export function findMatchingBracket(text: string, openIdx: number, openCh: string, closeCh: string): number {
  let depth = 0;
  for (let i = openIdx; i < text.length; i += 1) {
    if (text[i] === openCh) depth += 1;
    else if (text[i] === closeCh) {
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

// ---------------------------------------------------------------------------
// Literal folding (precedence-aware, bounded)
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
  if (op === '/') return b === 0 ? null : { value: a / b };
  if (op === '<') return { value: a < b };
  if (op === '>') return { value: a > b };
  if (op === '<=') return { value: a <= b };
  if (op === '>=') return { value: a >= b };
  return null;
}

export function evaluateLogicalBinary(op: string, a: unknown, b: unknown): FoldedLiteral | null {
  if (op === '&&' || op === 'and') return { value: a && b };
  if (op === '||' || op === 'or') return { value: a || b };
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
  if (STR_TOKEN_RE.test(t)) return { value: t };
  return bindings.get(t) ?? null;
}

export function isUnaryMinusPosition(expr: string, idx: number): boolean {
  const before = expr.slice(0, idx).trimEnd();
  return before.length === 0 || /[+\-*/=<>!&|(,]$/.test(before);
}

const COMPOUND_SENSITIVE_OPS = new Set(['<', '>', '+', '-']);

export function matchOpAt(expr: string, idx: number, ops: readonly string[]): string | null {
  for (const op of ops) {
    if (!expr.startsWith(op, idx)) continue;
    if (op === '-' && isUnaryMinusPosition(expr, idx)) continue;
    if (COMPOUND_SENSITIVE_OPS.has(op)) {
      const next = expr[idx + 1] ?? '';
      if (next === '=' || next === op) continue;
    }
    return op;
  }
  return null;
}

export function bracketDepthDelta(ch: string): number {
  if (ch === '(' || ch === '[' || ch === '{') return 1;
  return ch === ')' || ch === ']' || ch === '}' ? -1 : 0;
}

export function findTopLevelOperatorSplit(
  expr: string,
  ops: readonly string[]
): { left: string; op: string; right: string } | null {
  let depth = 0;
  let lastHit: { idx: number; op: string } | null = null;
  for (let i = 0; i < expr.length; i += 1) {
    depth += bracketDepthDelta(expr[i]);
    const op = depth === 0 ? matchOpAt(expr, i, ops) : null;
    if (op) {
      lastHit = { idx: i, op };
      i += op.length - 1;
    }
  }
  if (!lastHit) return null;
  const { idx, op } = lastHit;
  return { left: expr.slice(0, idx).trim(), op: op.trim(), right: expr.slice(idx + op.length).trim() };
}

export function foldUnary(t: string, bindings: ReadonlyMap<string, FoldedLiteral>, depth = 0): FoldedLiteral | null {
  if (depth >= MAX_FOLD_DEPTH) return null;
  const neg = /^(?:!|not\s+)(.+)$/.exec(t);
  if (neg) {
    const inner = foldPolyLiteral(neg[1], bindings, depth + 1);
    return inner ? { value: !isTruthy(inner.value) } : null;
  }
  const minus = /^-(.+)$/.exec(t);
  const operand = minus ? foldPolyLiteral(minus[1], bindings, depth + 1) : null;
  return operand && typeof operand.value === 'number' ? { value: -operand.value } : null;
}

export function foldBinary(t: string, bindings: ReadonlyMap<string, FoldedLiteral>, depth = 0): FoldedLiteral | null {
  if (depth >= MAX_FOLD_DEPTH) return null;
  for (const ops of OP_LEVELS) {
    const split = findTopLevelOperatorSplit(t, ops);
    if (!split || !split.left || !split.right) continue;
    const left = foldPolyLiteral(split.left, bindings, depth + 1);
    const right = foldPolyLiteral(split.right, bindings, depth + 1);
    return left && right ? evaluateBinaryLiteral(split.op, left.value, right.value) : null;
  }
  return null;
}

export function foldPolyLiteral(
  expr: string,
  bindings: ReadonlyMap<string, FoldedLiteral>,
  depth = 0
): FoldedLiteral | null {
  if (depth >= MAX_FOLD_DEPTH) return null;
  const t = stripOuterParens(expr);
  if (t.length === 0 || t.length > MAX_FOLD_EXPR_LENGTH) return null;
  return foldAtom(t, bindings) ?? foldBinary(t, bindings, depth) ?? foldUnary(t, bindings, depth);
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
