/**
 * AI-SDLC: Polyglot Token-Aware Structural AST Scanner
 * Supports Go, Rust, Java, C#, C/C++, and Python with exact delimiter tracking.
 */

import * as path from 'path';
import { FunctionMetrics, FunctionVisibility } from '../../types/index.js';

export interface RawFunctionBlock {
  name: string;
  body: string;
  startLine: number;
  endLine: number;
  visibility: FunctionVisibility;
}

export function skipQuoted(str: string, start: number): number {
  const quote = str[start];
  for (let i = start + 1; i < str.length; i++) {
    if (str[i] === '\\') {
      i++;
      continue;
    }
    if (str[i] === quote) return i;
  }
  return str.length - 1;
}

export function skipBalanced(str: string, start: number, openCh: string, closeCh: string): number {
  let depth = 0;
  for (let i = start; i < str.length; i++) {
    const ch = str[i];
    if (ch === '"' || ch === "'") {
      i = skipQuoted(str, i);
      continue;
    }
    if (ch === openCh) depth++;
    else if (ch === closeCh && --depth === 0) return i;
  }
  return str.length - 1;
}

export function skipAnnotation(str: string, start: number): number {
  let i = start + 1;
  while (i < str.length && /[\w.]/.test(str[i])) i++;
  if (str[i] === '(') return skipBalanced(str, i, '(', ')');
  return i - 1;
}

export function extractModifierPrefix(header: string): string {
  const noComments = header.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*/g, ' ');
  const out: string[] = [];
  for (let i = 0; i < noComments.length; i++) {
    const ch = noComments[i];
    if (ch === '[') {
      i = skipBalanced(noComments, i, '[', ']');
      out.push(' ');
    } else if (ch === '@') {
      i = skipAnnotation(noComments, i);
      out.push(' ');
    } else if (ch === '(') {
      break;
    } else {
      out.push(ch);
    }
  }
  return out.join('').trim();
}

export function classifyJvmOrDotNetVisibility(prefix: string, ext: string): FunctionVisibility {
  if (/\b(?:private|protected|internal)\b/.test(prefix)) return 'non-public';
  if (/\bpublic\b/.test(prefix)) return 'public';
  return ext === '.kt' ? 'public' : 'non-public';
}

export function classifyRustVisibility(prefix: string): FunctionVisibility {
  return /\bpub\s+(?:(?:async|unsafe|const|extern\s*(?:"[^"]*"\s*)?)\s*)*fn\b/.test(prefix)
    ? 'public'
    : 'non-public';
}

export function classifyPolyglotVisibility(header: string, name: string, ext: string): FunctionVisibility {
  if (ext === '.py') return name.startsWith('_') ? 'non-public' : 'public';
  if (ext === '.go') return /^[A-Z]/.test(name) ? 'public' : 'non-public';
  const prefix = extractModifierPrefix(header);
  if (ext === '.rs') return classifyRustVisibility(prefix);
  if (ext === '.cs' || ext === '.java' || ext === '.kt') return classifyJvmOrDotNetVisibility(prefix, ext);
  return /\bstatic\b/.test(prefix) ? 'non-public' : 'public';
}

export function extractFunctionsPolyglot(content: string, filePath: string): FunctionMetrics[] {
  const ext = path.extname(filePath).toLowerCase();
  return ext === '.py' ? extractPythonFunctionsPolyglot(content, filePath) : extractBraceFunctions(content, filePath);
}

export function isDocstringToggle(trimmed: string): boolean {
  const dCount = (trimmed.match(/"""/g) || []).length;
  const sCount = (trimmed.match(/'''/g) || []).length;
  return dCount % 2 === 1 || sCount % 2 === 1;
}

export function shouldAppendPythonBody(line: string, baseIndent: number, inDoc: boolean): boolean {
  if (inDoc || line.trim().length === 0) return true;
  const lineIndent = line.length - line.trimStart().length;
  return lineIndent > baseIndent;
}

export function parsePythonDefLine(line: string, inDoc: boolean): { name: string; indent: number } | null {
  if (inDoc) return null;
  const match = line.match(/^(\s*)(?:async\s+)?def\s+([a-zA-Z0-9_$]+)\s*\(/);
  return match ? { name: match[2], indent: match[1].length } : null;
}

export function computePythonEndLine(startLine: number, fnLines: string[]): number {
  for (let i = fnLines.length - 1; i >= 0; i--) {
    if (fnLines[i].trim().length > 0) return startLine + i;
  }
  return startLine;
}

export function updateParenDepth(line: string, currentDepth: number): number {
  let depth = currentDepth;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '(') depth++;
    else if (line[i] === ')') depth = Math.max(0, depth - 1);
  }
  return depth;
}

interface PythonScanState {
  currentFn: string | null;
  fnLines: string[];
  baseIndent: number;
  inDocstring: boolean;
  startLine?: number;
  headerParenDepth: number;
}

export function flushPythonBlock(
  state: { currentFn: string | null; fnLines: string[]; startLine?: number; headerParenDepth?: number },
  blocks: RawFunctionBlock[],
  lineIndex: number
): void {
  if (state.currentFn && state.fnLines.length > 0) {
    const startLine = state.startLine ?? lineIndex;
    const endLine = computePythonEndLine(startLine, state.fnLines);
    blocks.push({
      name: state.currentFn,
      body: state.fnLines.join('\n'),
      startLine,
      endLine,
      visibility: classifyPolyglotVisibility('', state.currentFn, '.py'),
    });
  }
  state.currentFn = null;
  state.fnLines = [];
  state.startLine = undefined;
  state.headerParenDepth = 0;
}

export function handlePythonBodyLine(
  raw: string,
  state: PythonScanState,
  blocks: RawFunctionBlock[],
  lineIndex: number
): void {
  if (state.headerParenDepth > 0 || shouldAppendPythonBody(raw, state.baseIndent, state.inDocstring)) {
    state.fnLines.push(raw);
    if (state.headerParenDepth > 0) {
      state.headerParenDepth = updateParenDepth(raw, state.headerParenDepth);
    }
  } else {
    flushPythonBlock(state, blocks, lineIndex);
  }
}

export function processPythonLine(
  raw: string,
  state: PythonScanState,
  blocks: RawFunctionBlock[],
  lineIndex: number
): void {
  if (isDocstringToggle(raw.trim())) state.inDocstring = !state.inDocstring;

  const defMatch = parsePythonDefLine(raw, state.inDocstring);
  if (defMatch) {
    flushPythonBlock(state, blocks, lineIndex);
    state.currentFn = defMatch.name;
    state.baseIndent = defMatch.indent;
    state.fnLines = [raw];
    state.startLine = lineIndex;
    state.headerParenDepth = updateParenDepth(raw, 0);
    return;
  }

  if (state.currentFn) {
    handlePythonBodyLine(raw, state, blocks, lineIndex);
  }
}

export function extractPythonFunctionsPolyglot(content: string, filePath: string): FunctionMetrics[] {
  const lines = content.split('\n');
  const blocks: RawFunctionBlock[] = [];
  const state: PythonScanState = {
    currentFn: null,
    fnLines: [],
    baseIndent: 0,
    inDocstring: false,
    startLine: undefined,
    headerParenDepth: 0,
  };

  for (let i = 0; i < lines.length; i++) {
    processPythonLine(lines[i], state, blocks, i);
  }

  flushPythonBlock(state, blocks, lines.length);

  return buildMetricsFromBlocks(blocks, content, filePath);
}

export interface BraceScanState {
  currentFn: string | null;
  braceCount: number;
  fnLines: string[];
  inBlockComment: boolean;
  rawTerm: string | null;
  sawBrace?: boolean;
  startLine?: number;
  header?: string;
}

export function tryStartBraceFunction(line: string, state: BraceScanState, ext: string, prevModifier = ''): void {
  if (state.currentFn || state.inBlockComment || state.rawTerm) return;
  const candidate = matchFunctionHeader(line, ext);
  if (candidate) {
    state.currentFn = candidate;
    state.braceCount = 0;
    state.fnLines = [];
    state.sawBrace = false;
    state.header = prevModifier + line;
  }
}

export function updateBraceScanState(line: string, state: BraceScanState, ext: string): void {
  const res = scanBracesInLine(line, state.inBlockComment, state.rawTerm, ext);
  state.inBlockComment = res.nowInBlock;
  state.rawTerm = res.nowRawTerm;
  state.braceCount += res.delta;
  if (res.sawBrace) state.sawBrace = true;
}

export function processBraceLine(
  line: string,
  state: BraceScanState,
  blocks: RawFunctionBlock[],
  lineIndex: number,
  ext: string,
  prevModifier = ''
): void {
  const wasIdle = !state.currentFn;
  tryStartBraceFunction(line, state, ext, prevModifier);
  if (state.currentFn) {
    if (wasIdle) state.startLine = lineIndex;
    state.fnLines.push(line);
  }
  updateBraceScanState(line, state, ext);
  if (state.currentFn && state.braceCount === 0 && state.sawBrace) {
    finishBlock(state, blocks, lineIndex, ext);
  }
}

const SKIP_HEADER_PREFIX = /^(?:\/\/|\/\*|\*|#|\[|new\b|return\b|throw\b|yield\b|await\b|var\b|let\b|const\b)/;

export function isAllmanHeaderStart(line: string, ext: string): boolean {
  if (ext === '.go' || ext === '.rs') return false;
  const trimmed = line.trim();
  if (!trimmed || SKIP_HEADER_PREFIX.test(trimmed)) return false;
  return trimmed.includes('(') && !/[{};]|=>/.test(trimmed);
}

const STANDALONE_MODIFIER_RE =
  /^(?:(?:public|private|protected|internal|pub(?:\([^)]*\))?|static|async|unsafe|const|virtual|override|sealed|abstract|final|synchronized|default)\s*)+$/;

export function findPrecedingModifierLine(lines: string[], startIndex: number): string {
  for (let k = startIndex - 1; k >= 0; k--) {
    const t = lines[k].trim();
    if (!t || t.startsWith('//')) continue;
    return STANDALONE_MODIFIER_RE.test(t) ? `${t} ` : '';
  }
  return '';
}

export function collectAllmanHeader(
  lines: string[],
  startIndex: number
): { name: string; endIndex: number; header: string } | null {
  const parts: string[] = [];
  const limit = Math.min(lines.length, startIndex + 12);
  for (let j = startIndex; j < limit; j++) {
    const trimmed = lines[j].trim();
    if (!trimmed || trimmed.startsWith('//')) continue;
    if (trimmed.includes('{')) {
      parts.push(trimmed);
      const header = findPrecedingModifierLine(lines, startIndex) + parts.join(' ').replace(/\s+/g, ' ');
      const name = matchCStyleHeader(header);
      return name ? { name, endIndex: j, header } : null;
    }
    if (/[;}]|=>/.test(trimmed)) return null;
    parts.push(trimmed);
  }
  return null;
}

export function resetBraceState(state: BraceScanState): void {
  state.currentFn = null;
  state.fnLines = [];
  state.sawBrace = false;
  state.startLine = undefined;
  state.header = undefined;
}

export function finishBlock(state: BraceScanState, blocks: RawFunctionBlock[], endLine: number, ext: string): void {
  blocks.push({
    name: state.currentFn!,
    body: state.fnLines.join('\n'),
    startLine: state.startLine ?? endLine,
    endLine,
    visibility: classifyPolyglotVisibility(state.header ?? '', state.currentFn!, ext),
  });
  resetBraceState(state);
}

export function tryConsumeAllmanHeader(
  lines: string[],
  i: number,
  state: BraceScanState,
  blocks: RawFunctionBlock[],
  ext: string
): number {
  if (state.currentFn || state.inBlockComment || state.rawTerm || !isAllmanHeaderStart(lines[i], ext)) return -1;
  const allman = collectAllmanHeader(lines, i);
  if (!allman) return -1;
  const fnLines = lines.slice(i, allman.endIndex + 1);
  Object.assign(state, { currentFn: allman.name, braceCount: 0, sawBrace: false, startLine: i, header: allman.header, fnLines });
  updateBraceScanState(lines[allman.endIndex], state, ext);
  if (state.braceCount === 0 && state.sawBrace) finishBlock(state, blocks, allman.endIndex, ext);
  return allman.endIndex;
}

export function extractBraceFunctions(content: string, filePath: string): FunctionMetrics[] {
  const ext = path.extname(filePath).toLowerCase();
  const lines = content.split('\n');
  const blocks: RawFunctionBlock[] = [];
  const state: BraceScanState = { currentFn: null, braceCount: 0, fnLines: [], inBlockComment: false, rawTerm: null };

  for (let i = 0; i < lines.length; i++) {
    const consumedEnd = tryConsumeAllmanHeader(lines, i, state, blocks, ext);
    if (consumedEnd >= 0) {
      i = consumedEnd;
    } else {
      const prevModifier = state.currentFn ? '' : findPrecedingModifierLine(lines, i);
      processBraceLine(lines[i], state, blocks, i, ext, prevModifier);
    }
  }

  return buildMetricsFromBlocks(blocks, content, filePath);
}

const HEADER_EXCLUSIONS = new Set([
  'if', 'for', 'foreach', 'while', 'switch', 'catch', 'select', 'match',
  'class', 'struct', 'interface', 'record', 'enum', 'namespace', 'using',
  'lock', 'fixed', 'synchronized', 'try', 'else',
]);

export function matchCStyleHeader(line: string): string | null {
  if (!line.includes('(') && !line.includes('function ')) return null;
  const match = line.match(
    /(?:(?:public|private|protected|internal|static|async|virtual|override|sealed|abstract|final|synchronized|default|fn)\s+)*(?:function\s+([a-zA-Z0-9_$]+)|(?:[a-zA-Z0-9_<>[\]?,.]+\s+)+([a-zA-Z0-9_$]+)\s*(?:<[^>]+>)?\s*\([^;{}]*\)\s*(?:where\s+[^{]+|throws\s+[^{]+)?\{|([a-zA-Z0-9_$]+)\s*\([^;{}]*\)\s*(?::\s*[^{]+\s*)?\{)/
  );
  if (!match) return null;
  const candidate = match[1] || match[2] || match[3];
  return candidate && !HEADER_EXCLUSIONS.has(candidate) ? candidate : null;
}

export function matchFunctionHeader(line: string, ext: string): string | null {
  const trimmed = line.trim();
  if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('#')) {
    return null;
  }

  if (ext === '.go') {
    const match = line.match(/func\s+(?:\([^)]*\)\s*)?([a-zA-Z0-9_$]+)\s*(?:\[[^\]]*\])?\s*\(/);
    return match ? match[1] : null;
  }
  if (ext === '.rs') {
    const match = line.match(
      /(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(?:unsafe\s+)?(?:const\s+)?(?:extern\s*(?:"[^"]*"\s*)?)?fn\s+([a-zA-Z0-9_$]+)\s*(?:<[^>]*>)?\s*\(/
    );
    return match ? match[1] : null;
  }
  return matchCStyleHeader(line);
}

export interface ScanResult {
  delta: number;
  nowInBlock: boolean;
  nowRawTerm: string | null;
  sawBrace?: boolean;
}

export function detectRustOrGoRawString(sub: string, ext: string): { term: string; advance: number } | null {
  if (ext === '.rs') {
    const m = sub.match(/^r(#*)"/);
    return m ? { term: `"${m[1]}`, advance: m[0].length - 1 } : null;
  }
  if (ext === '.go' && sub.startsWith('`')) {
    return { term: '`', advance: 0 };
  }
  return null;
}

export function detectCsJavaOrCppRawString(sub: string, ext: string): { term: string; advance: number } | null {
  if (ext === '.cs' || ext === '.java') {
    const m = sub.match(/^\$*("{3,})/);
    if (m) return { term: m[1], advance: m[0].length - 1 };
    const v = ext === '.cs' ? sub.match(/^(@\$|\$@|@)"/) : null;
    return v ? { term: '"', advance: v[0].length - 1 } : null;
  }
  const cpp = sub.match(/^R"([a-zA-Z0-9_]*)\(/);
  return cpp ? { term: `)${cpp[1]}"`, advance: cpp[0].length - 1 } : null;
}

export function detectRawStringOpen(line: string, index: number, ext: string): { term: string; advance: number } | null {
  const sub = line.slice(index);
  return detectRustOrGoRawString(sub, ext) || detectCsJavaOrCppRawString(sub, ext);
}

export function consumeRawOrBlock(
  line: string,
  index: number,
  state: { inBlock: boolean; rawTerm: string | null }
): { advance: number; handled: boolean } {
  if (state.inBlock) {
    if (line[index] === '*' && line[index + 1] === '/') {
      state.inBlock = false;
      return { advance: 1, handled: true };
    }
    return { advance: 0, handled: true };
  }
  if (state.rawTerm) {
    if (line.startsWith(state.rawTerm, index)) {
      const len = state.rawTerm.length - 1;
      state.rawTerm = null;
      return { advance: len, handled: true };
    }
    return { advance: 0, handled: true };
  }
  return { advance: 0, handled: false };
}

export function consumeNormalQuote(
  line: string,
  index: number,
  state: { inString: string | null }
): { advance: number; handled: boolean } {
  if (!state.inString) return { advance: 0, handled: false };
  const ch = line[index];
  if (ch === '\\') return { advance: 1, handled: true };
  if (ch === state.inString) state.inString = null;
  return { advance: 0, handled: true };
}

export function applyQuoteOrBrace(
  ch: string,
  state: { delta: number; inString: string | null; sawBrace?: boolean }
): void {
  if (ch === '"' || ch === "'") {
    state.inString = ch;
    return;
  }
  if (ch === '{') {
    state.delta++;
    state.sawBrace = true;
  }
  if (ch === '}') state.delta--;
}

export function stepActiveCodeToken(
  line: string,
  j: number,
  ext: string,
  state: { delta: number; inBlock: boolean; rawTerm: string | null; inString: string | null; sawBrace?: boolean }
): { advance: number; stop: boolean } {
  const pair = line.slice(j, j + 2);
  if (pair === '//') return { advance: 0, stop: true };
  if (pair === '/*') {
    state.inBlock = true;
    return { advance: 1, stop: false };
  }
  const rawOpen = detectRawStringOpen(line, j, ext);
  if (rawOpen) {
    state.rawTerm = rawOpen.term;
    return { advance: rawOpen.advance, stop: false };
  }
  applyQuoteOrBrace(line[j], state);
  return { advance: 0, stop: false };
}

export function scanBracesInLine(
  line: string,
  wasInBlock: boolean,
  wasRawTerm: string | null,
  ext: string
): ScanResult {
  const state = { delta: 0, inBlock: wasInBlock, rawTerm: wasRawTerm, inString: null as string | null, sawBrace: false };

  for (let j = 0; j < line.length; j++) {
    const rawOrBlock = consumeRawOrBlock(line, j, state);
    if (rawOrBlock.handled) {
      j += rawOrBlock.advance;
      continue;
    }
    const quoteStep = consumeNormalQuote(line, j, state);
    if (quoteStep.handled) {
      j += quoteStep.advance;
      continue;
    }
    const codeStep = stepActiveCodeToken(line, j, ext, state);
    if (codeStep.stop) break;
    j += codeStep.advance;
  }

  return { delta: state.delta, nowInBlock: state.inBlock, nowRawTerm: state.rawTerm, sawBrace: state.sawBrace };
}

export function buildMetricsFromBlocks(blocks: RawFunctionBlock[], content: string, filePath: string): FunctionMetrics[] {
  if (blocks.length === 0) {
    const smells = detectPolyglotSmells(content);
    if (smells.length > 0) {
      return [
        {
          functionName: 'main_module',
          filePath,
          loc: 1,
          cyclomatic: 1,
          cognitive: 0,
          maintainability: 100,
          codeSmells: smells,
        },
      ];
    }
    return [];
  }
  return blocks.map((b) => calculatePolyglotMetrics(b.body, b.name, filePath, b.startLine, b.endLine, b.visibility));
}

export function detectPolyglotSmells(body: string): string[] {
  const smells: string[] = [];
  if (/#\s*noqa|#\s*type:\s*ignore|@SuppressWarnings|#pragma\s+warning\s+disable/.test(body)) {
    smells.push('Supresión no autorizada de linter');
  }
  return smells;
}

export function stripStringsAndComments(body: string, ext: string): string {
  let cleaned = body;
  if (ext === '.py') {
    cleaned = cleaned.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, '""').replace(/#.*/g, '');
  } else {
    cleaned = cleaned
      .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
      .replace(/r(#+)"[\s\S]*?"\1/g, '""')
      .replace(/R"([a-zA-Z0-9_]*)\([\s\S]*?\)\1"/g, '""')
      .replace(/\$*"{3,}[\s\S]*?"{3,}/g, '""')
      .replace(/`[\s\S]*?`/g, '""');
  }
  return cleaned.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
}

export function computeHalsteadMI(body: string, cyclomatic: number, loc: number, commentCount: number): number {
  const safeLoc = Math.max(1, loc);
  const cleanText = body.replace(/\/\*[\s\S]*?\*\/|\/\/.*|#.*/g, '');
  const tokens = cleanText.split(/[\s,;().{}[\]=+\-*/<>!&|:]+/).filter((t) => t.length > 0);
  const N = tokens.length || 1;
  const n = new Set(tokens).size || 1;
  const V = Math.max(1, N * Math.log2(Math.max(2, n)));

  const totalLines = safeLoc + commentCount;
  const perCM = totalLines > 0 ? commentCount / totalLines : 0;
  const commentWeight = 50 * Math.sin(Math.sqrt(2.4 * perCM));

  const rawMI = 171 - 5.2 * Math.log(V) - 0.23 * cyclomatic - 16.2 * Math.log(safeLoc) + commentWeight;
  return Math.round(Math.max(0, Math.min(100, (rawMI * 100) / 171)) * 10) / 10;
}

export function isCommentLine(line: string, isPy: boolean): boolean {
  return isPy
    ? line.startsWith('#') || line.startsWith('"""') || line.startsWith("'''")
    : line.startsWith('//') || line.startsWith('/*') || line.startsWith('*');
}

export function countCommentsAndLoc(rawLines: string[], isPy: boolean): { loc: number; commentCount: number; cleanLines: string[] } {
  const commentCount = rawLines.filter((l) => isCommentLine(l, isPy)).length;
  const loc = Math.max(1, rawLines.length - commentCount);
  const cleanLines = rawLines.filter((l) => !isCommentLine(l, isPy));
  return { loc, commentCount, cleanLines };
}

export function computePolyglotLines(startLine: number | undefined, endLine: number | undefined, loc: number) {
  const line = startLine !== undefined ? startLine + 1 : 1;
  return { line, endLine: endLine !== undefined ? endLine + 1 : line + Math.max(1, loc) - 1 };
}

export function analyzePolyglotBody(body: string, ext: string) {
  const isPy = ext === '.py';
  const rawLines = body.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const { loc, commentCount } = countCommentsAndLoc(rawLines, isPy);
  const stripped = stripStringsAndComments(body, ext);
  const cyclomatic = computePolyglotCyclomatic(stripped, ext);
  const cognitive = computePolyglotCognitive(stripped.split(/\r?\n/).filter((l) => l.trim().length > 0), isPy);
  return { loc, cyclomatic, cognitive, maintainability: computeHalsteadMI(body, cyclomatic, loc, commentCount) };
}

export function calculatePolyglotMetrics(
  body: string,
  name: string,
  filePath: string,
  startLine?: number,
  endLine?: number,
  visibility?: FunctionVisibility
): FunctionMetrics {
  const metrics = analyzePolyglotBody(body, path.extname(filePath).toLowerCase());
  return {
    functionName: name,
    filePath,
    ...metrics,
    codeSmells: detectPolyglotSmells(body),
    ...computePolyglotLines(startLine, endLine, metrics.loc),
    visibility,
  };
}

export function getCyclomaticPattern(ext: string): RegExp {
  if (ext === '.py') {
    return /\b(if|elif|for|while|except|case)\b|\b(and|or)\b/g;
  }
  if (ext === '.go') {
    return /\b(if|for|case|select)\b|&&|\|\|/g;
  }
  if (ext === '.rs') {
    return /\b(if|for|while|match)\b|&&|\|\||\?/g;
  }
  if (ext === '.cs') {
    return /\b(if|else\s+if|for|foreach|while|catch|case|when)\b|\?\?|\?\.(?=[a-zA-Z_])|&&|\|\|/g;
  }
  if (ext === '.java') {
    return /\b(if|else\s+if|for|while|catch|case|when)\b|&&|\|\|/g;
  }
  return /\b(if|else\s+if|for|while|catch|case)\b|\?|&&|\|\|/g;
}

export function computePolyglotCyclomatic(strippedBody: string, ext: string): number {
  const regex = getCyclomaticPattern(ext);
  const matches = strippedBody.match(regex);
  return 1 + (matches ? matches.length : 0);
}

const PY_COGNITIVE_RE = /\b(if|elif|for|while|except|match)\b/;
const BRACE_COGNITIVE_RE = /\b(if|for|foreach|while|catch|match|select|switch)\b/;

export function computePythonCognitive(lines: string[]): number {
  let cognitive = 0;
  const baseIndent = lines.length > 0 ? lines[0].length - lines[0].trimStart().length : 0;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (PY_COGNITIVE_RE.test(line)) {
      const relIndent = Math.max(0, line.length - line.trimStart().length - baseIndent - 4);
      cognitive += 1 + Math.floor(relIndent / 4);
    }
  }
  return cognitive;
}

export function computeBraceCognitive(lines: string[]): number {
  let cognitive = 0;
  let nesting = 0;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (BRACE_COGNITIVE_RE.test(line)) {
      cognitive += 1 + nesting;
    }
    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;
    nesting = Math.max(0, nesting + opens - closes);
  }
  return cognitive;
}

export function computePolyglotCognitive(lines: string[], isPy: boolean): number {
  return isPy ? computePythonCognitive(lines) : computeBraceCognitive(lines);
}
