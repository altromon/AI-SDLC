/**
 * AI-SDLC: Gate 16 — Polyglot Test Block Extractor (Python, Go, Rust, C#, Java)
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        TSK-099-01
 *
 * Extracts test method blocks with balanced attribute/annotation scanning,
 * C# expression-bodied method support, stacked attribute deduplication,
 * Python multi-line def signatures, and Go suite receivers / unnamed *testing.T.
 */

import type { TestQualityLanguage } from '../types/index.js';
import {
  buildLineIndex,
  countNewlines,
  findMatchingBrace,
  findMatchingBracket,
  findMatchingParen,
  lineAt,
} from './test-quality-polyglot-lexer.js';

export type PolyglotLanguage = Exclude<TestQualityLanguage, 'typescript' | 'javascript'>;

export interface TestBlock {
  name: string;
  line: number;
  bodyLine: number;
  attrs: string;
  params: string;
  body: string;
}

export interface BraceBlockSpec {
  name: string;
  start: number;
  open: number;
  attrs: string;
  params: string;
}

export interface ScannedMethodBody {
  name: string;
  params: string;
  attrs: string;
  bodyStart: number;
  bodyEnd: number;
}

const GO_TEST_RE =
  /\bfunc\s+(?:\([^)]+\)\s+(Test\w*)\s*\(\s*\)|(Test\w*)\s*\(\s*(?:\w+\s+)?\*testing\.T\s*\))\s*\{/g;

const MARKER_RE: Readonly<Record<'rust' | 'csharp' | 'java', RegExp>> = {
  rust: /#\[(?:\w+::)*(?:test|rstest|test_case)\b/g,
  csharp: /\[(?:Fact|Theory|Test|TestMethod|TestCase|DataTestMethod)\b/g,
  java: /@(?:Test|ParameterizedTest|RepeatedTest|TestFactory)(?!\w)/g,
};

const SKIP_ATTR_RE =
  /\bSkip\s*=|\[(?:Ignore|Explicit)\b|@(?:Disabled|Ignore)(?!\w)|#\[ignore(?:\s*=|\s*\(|])/;
const PRE_SKIP_RE = /@(?:Disabled|Ignore)(?!\w)|\[Ignore\b|#\[ignore(?:\s*=|\s*\(|])/;

const PY_DEF_RE = /^([ \t]*)(?:async[ \t]+)?def[ \t]+(test\w*)[ \t]*\(([^)]*)\)[^:\n]*:[ \t]*(.*)$/;
const PY_DEF_START_RE = /^([ \t]*)(?:async[ \t]+)?def[ \t]+(test\w*)[ \t]*\(/;
const PY_SKIP_RE = /@[\w.]*skip/;
const MAX_PY_SIG_LINES = 20;

export function lineInBlock(block: TestBlock, offset: number): number {
  return block.bodyLine + countNewlines(block.body.slice(0, Math.max(0, offset)));
}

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
    const name = m[1] || m[2] || '<anonymous>';
    blocks.push(makeBraceBlock(stripped, lineIndex, { name, start, open, attrs: '', params: '' }));
  }
  return blocks;
}

export function isSkippedTest(stripped: string, markerStart: number, attrs: string): boolean {
  if (SKIP_ATTR_RE.test(attrs)) return true;
  const before = stripped.slice(Math.max(0, markerStart - 160), markerStart);
  const boundary = Math.max(before.lastIndexOf('}'), before.lastIndexOf(';'));
  return PRE_SKIP_RE.test(before.slice(boundary + 1));
}

export function skipWhitespace(text: string, pos: number): number {
  let i = pos;
  while (i < text.length && /\s/.test(text[i])) i += 1;
  return i;
}

export function advanceSingleAttribute(text: string, pos: number, language: 'rust' | 'csharp' | 'java'): number {
  if (language === 'rust' && text.startsWith('#[', pos)) {
    return Math.min(text.length, findMatchingBracket(text, pos + 1, '[', ']') + 1);
  }
  if (language === 'csharp' && text[pos] === '[') {
    return Math.min(text.length, findMatchingBracket(text, pos, '[', ']') + 1);
  }
  if (language === 'java' && text[pos] === '@') {
    const idMatch = /^@[\w.]+/.exec(text.slice(pos));
    if (!idMatch) return pos;
    let next = skipWhitespace(text, pos + idMatch[0].length);
    if (text[next] === '(') next = Math.min(text.length, findMatchingParen(text, next) + 1);
    return next;
  }
  return pos;
}

export function collectAttributeSpan(
  stripped: string,
  start: number,
  language: 'rust' | 'csharp' | 'java'
): { attrs: string; sigStart: number } {
  let pos = start;
  const parts: string[] = [];
  while (pos < stripped.length) {
    pos = skipWhitespace(stripped, pos);
    const next = advanceSingleAttribute(stripped, pos, language);
    if (next === pos) break;
    parts.push(stripped.slice(pos, next));
    pos = next;
  }
  return { attrs: parts.join(' '), sigStart: pos };
}

export function findExpressionBodyEnd(text: string, start: number): number {
  let depth = 0;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
    else if (ch === ';' && depth <= 0) return i;
  }
  return text.length;
}

export function findMethodBodyDelimiters(
  stripped: string,
  afterParams: number,
  language: 'rust' | 'csharp' | 'java'
): { bodyStart: number; bodyEnd: number } | null {
  for (let i = afterParams; i < stripped.length; i += 1) {
    const ch = stripped[i];
    if (ch === ';') return null;
    if (ch === '{') return { bodyStart: i + 1, bodyEnd: findMatchingBrace(stripped, i) };
    if (language === 'csharp' && ch === '=' && stripped[i + 1] === '>') {
      return { bodyStart: i + 2, bodyEnd: findExpressionBodyEnd(stripped, i + 2) };
    }
  }
  return null;
}

export function scanMarkedMethod(
  stripped: string,
  markerStart: number,
  language: 'rust' | 'csharp' | 'java'
): ScannedMethodBody | null {
  const { attrs, sigStart } = collectAttributeSpan(stripped, markerStart, language);
  const openParen = stripped.indexOf('(', sigStart);
  if (openParen === -1) return null;
  const sigPrefix = stripped.slice(sigStart, openParen);
  if (sigPrefix.includes('{') || sigPrefix.includes(';')) return null;
  const closeParen = findMatchingParen(stripped, openParen);
  if (closeParen >= stripped.length) return null;
  const delims = findMethodBodyDelimiters(stripped, closeParen + 1, language);
  if (!delims) return null;
  const nameMatch = /(\w+)\s*(?:<[^<>]*>)?\s*$/.exec(sigPrefix);
  return {
    name: nameMatch ? nameMatch[1] : '<anonymous>',
    params: stripped.slice(openParen + 1, closeParen).trim(),
    attrs,
    bodyStart: delims.bodyStart,
    bodyEnd: delims.bodyEnd,
  };
}

export function extractMarkerBlocks(
  stripped: string,
  lineIndex: readonly number[],
  language: 'rust' | 'csharp' | 'java'
): TestBlock[] {
  const blocks: TestBlock[] = [];
  const seenBodies = new Set<number>();
  for (const m of stripped.matchAll(MARKER_RE[language])) {
    const start = m.index ?? 0;
    const scanned = scanMarkedMethod(stripped, start, language);
    if (!scanned || seenBodies.has(scanned.bodyStart)) continue;
    seenBodies.add(scanned.bodyStart);
    if (isSkippedTest(stripped, start, scanned.attrs)) continue;
    blocks.push({
      name: scanned.name,
      line: lineAt(lineIndex, start),
      bodyLine: lineAt(lineIndex, scanned.bodyStart),
      attrs: scanned.attrs,
      params: scanned.params,
      body: stripped.slice(scanned.bodyStart, scanned.bodyEnd),
    });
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

export function matchMultilinePythonDef(
  lines: readonly string[],
  startIdx: number
): { indent: number; name: string; params: string; inline: string; sigEndIdx: number } | null {
  const startMatch = PY_DEF_START_RE.exec(lines[startIdx]);
  if (!startMatch) return null;
  let joined = '';
  const limit = Math.min(lines.length, startIdx + MAX_PY_SIG_LINES);
  for (let j = startIdx; j < limit; j += 1) {
    joined += (j === startIdx ? '' : ' ') + lines[j].trim();
    const single = PY_DEF_RE.exec(`${startMatch[1]}${joined}`);
    if (single) {
      return {
        indent: startMatch[1].length,
        name: single[2],
        params: single[3],
        inline: single[4],
        sigEndIdx: j,
      };
    }
  }
  return null;
}

export function buildMultilinePythonBlock(
  lines: readonly string[],
  startIdx: number,
  attrs: string
): { block: TestBlock; end: number } | null {
  const multi = matchMultilinePythonDef(lines, startIdx);
  if (!multi) return null;
  const end = pythonBlockEnd(lines, multi.sigEndIdx, multi.indent);
  const inline = multi.inline.trim() === '' ? '' : `${multi.inline}\n`;
  const block: TestBlock = {
    name: multi.name,
    line: startIdx + 1,
    bodyLine: inline ? multi.sigEndIdx + 1 : multi.sigEndIdx + 2,
    attrs,
    params: multi.params.replace(/\b(?:self|cls)\b,?/g, '').trim(),
    body: inline + lines.slice(multi.sigEndIdx + 1, end).join('\n'),
  };
  return { block, end };
}

export function extractPythonBlocks(stripped: string): TestBlock[] {
  const lines = stripped.split('\n');
  const blocks: TestBlock[] = [];
  for (let i = 0; i < lines.length; ) {
    const attrs = PY_DEF_START_RE.test(lines[i]) ? pythonDecorators(lines, i) : '';
    const single = PY_DEF_RE.exec(lines[i]);
    if (single && !PY_SKIP_RE.test(attrs)) {
      const { block, end } = buildPythonTestBlock(lines, i, single, attrs);
      blocks.push(block);
      i = end;
      continue;
    }
    const multi = !single && !PY_SKIP_RE.test(attrs) ? buildMultilinePythonBlock(lines, i, attrs) : null;
    if (multi) {
      blocks.push(multi.block);
      i = multi.end;
      continue;
    }
    i += 1;
  }
  return blocks;
}

export function extractTestBlocks(stripped: string, language: PolyglotLanguage): TestBlock[] {
  if (language === 'python') return extractPythonBlocks(stripped);
  const lineIndex = buildLineIndex(stripped);
  return language === 'go' ? extractGoBlocks(stripped, lineIndex) : extractMarkerBlocks(stripped, lineIndex, language);
}
