/**
 * @aisdlc/core — Linear-Time Razor/Blazor (.razor / .cshtml) Extractor
 * Cites: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001, CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
 */

import * as path from 'path';
import type { FunctionMetrics } from '../../types/index.js';
import { extractFunctionsPolyglot } from '../../verifiers/ast/polyglot-scanner.js';
import { sanitizeControlAndFences } from '../cache/fs-code-graph-cache.js';
import {
  CODE_GRAPH_LIMITS,
  type AdapterExtractResult,
  type SymbolSignature,
} from '../types.js';
import {
  extractDeclarationSignature,
  extractTypeSymbols,
  mergePolyglotSymbols,
  sanitizeUntrustedSignature,
} from './polyglot-fallback-adapter.js';

export const SAFE_IDENTIFIER_REGEX = /^[A-Za-z_][A-Za-z0-9_.]*$/;
const SIMPLE_COMPONENT_NAME_REGEX = /^[A-Za-z_][A-Za-z0-9_]*$/;
const CODE_BLOCK_START_REGEX = /^\s*@(?:code|functions)\b/;
const COMPONENT_TAG_REGEX = /<([A-Z][A-Za-z0-9_]*)\b/g;

export interface RazorCodeBlock {
  readonly content: string;
  readonly startLine: number;
  readonly endLine: number;
}

export interface BraceScanState {
  depth: number;
  inString: boolean;
  inVerbatim: boolean;
  inChar: boolean;
  inBlockComment: boolean;
  started: boolean;
}

export function sanitizeRazorToken(raw: string): string {
  return sanitizeControlAndFences(raw, CODE_GRAPH_LIMITS.MAX_SIGNATURE_CHARS);
}

export function parsePageOrInheritsDirective(
  trimmed: string,
  lineNumber: number,
  symbols: SymbolSignature[],
  imports: Set<string>
): boolean {
  const pageMatch = trimmed.match(/^@page\s+"([^"]+)"/);
  if (pageMatch?.[1]) {
    const cleanRoute = sanitizeRazorToken(pageMatch[1]);
    if (cleanRoute) {
      symbols.push({
        name: cleanRoute,
        kind: 'const',
        signature: sanitizeUntrustedSignature(trimmed),
        exported: true,
        line: lineNumber,
      });
    }
    return true;
  }
  const inheritsMatch = trimmed.match(/^@inherits\s+([^\s;]+)/);
  if (inheritsMatch?.[1]) {
    if (SAFE_IDENTIFIER_REGEX.test(inheritsMatch[1])) imports.add(inheritsMatch[1]);
    return true;
  }
  return false;
}

export function parseUsingOrInjectDirective(
  trimmed: string,
  lineNumber: number,
  symbols: SymbolSignature[],
  imports: Set<string>
): void {
  const usingMatch = trimmed.match(/^@using\s+([^\s;]+)\s*;?$/);
  if (usingMatch?.[1]) {
    if (SAFE_IDENTIFIER_REGEX.test(usingMatch[1])) imports.add(usingMatch[1]);
    return;
  }
  const injectMatch = trimmed.match(/^@inject\s+([^\s]+)\s+([^\s;]+)\s*;?$/);
  if (!injectMatch) return;
  if (SAFE_IDENTIFIER_REGEX.test(injectMatch[1])) imports.add(injectMatch[1]);
  if (SAFE_IDENTIFIER_REGEX.test(injectMatch[2])) {
    symbols.push({
      name: sanitizeRazorToken(injectMatch[2]),
      kind: 'const',
      signature: sanitizeUntrustedSignature(trimmed),
      exported: true,
      line: lineNumber,
    });
  }
}

export function extractRazorDirectives(
  lines: readonly string[]
): { symbols: SymbolSignature[]; imports: string[] } {
  const symbols: SymbolSignature[] = [];
  const imports = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed.startsWith('@')) continue;
    if (!parsePageOrInheritsDirective(trimmed, i + 1, symbols, imports)) {
      parseUsingOrInjectDirective(trimmed, i + 1, symbols, imports);
    }
  }
  return { symbols, imports: [...imports] };
}

export function advanceCommentOrVerbatim(ch: string, next: string, idx: number, state: BraceScanState): number {
  if (state.inBlockComment) {
    if (ch === '*' && next === '/') {
      state.inBlockComment = false;
      return idx + 1;
    }
    return idx;
  }
  if (state.inVerbatim) {
    if (ch === '"' && next === '"') return idx + 1;
    if (ch === '"') state.inVerbatim = false;
    return idx;
  }
  return -1;
}

export function advanceQuotedLiteral(ch: string, idx: number, state: BraceScanState): number {
  if (state.inString) {
    if (ch === '\\') return idx + 1;
    if (ch === '"') state.inString = false;
    return idx;
  }
  if (state.inChar) {
    if (ch === '\\') return idx + 1;
    if (ch === "'") state.inChar = false;
    return idx;
  }
  return -1;
}

export function enterLiteralOrComment(
  ch: string,
  next: string,
  idx: number,
  state: BraceScanState,
  next2 = ''
): number {
  const pair = ch + next;
  if (pair === '/*') {
    state.inBlockComment = true;
    return idx + 1;
  }
  if (next2 === '"' && (pair === '@$' || pair === '$@')) {
    state.inVerbatim = true;
    return idx + 2;
  }
  if (pair === '@"') {
    state.inVerbatim = true;
    return idx + 1;
  }
  if (ch === '"') state.inString = true;
  else if (ch === "'") state.inChar = true;
  else return -1;
  return idx;
}

export function advanceRazorToken(
  ch: string,
  next: string,
  idx: number,
  state: BraceScanState,
  next2 = ''
): number {
  const skip = advanceCommentOrVerbatim(ch, next, idx, state);
  if (skip !== -1) return skip;
  const quoted = advanceQuotedLiteral(ch, idx, state);
  if (quoted !== -1) return quoted;
  return enterLiteralOrComment(ch, next, idx, state, next2);
}

export function isInsideLiteralOrComment(state: BraceScanState): boolean {
  return state.inBlockComment || state.inVerbatim || state.inString || state.inChar;
}

export function updateBraceDepth(ch: string, state: BraceScanState): boolean {
  if (ch === '{') {
    state.depth++;
    state.started = true;
    return false;
  }
  return ch === '}' && state.started && --state.depth === 0;
}

export function scanCodeBlockLine(line: string, state: BraceScanState): boolean {
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1] ?? '';
    const next2 = line[i + 2] ?? '';
    if (!isInsideLiteralOrComment(state) && ch === '/' && next === '/') break;
    const nextIdx = advanceRazorToken(ch, next, i, state, next2);
    if (nextIdx !== -1) {
      i = nextIdx;
      continue;
    }
    if (updateBraceDepth(ch, state)) return true;
  }
  return false;
}

export function createInitialBraceState(): BraceScanState {
  return {
    depth: 0,
    inString: false,
    inVerbatim: false,
    inChar: false,
    inBlockComment: false,
    started: false,
  };
}

export function collectSingleCodeBlock(
  lines: readonly string[],
  startIdx: number
): { block: RazorCodeBlock; nextIdx: number } | null {
  const state = createInitialBraceState();
  const bodyLines: string[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const rawLine = i === startIdx ? lines[i].replace(CODE_BLOCK_START_REGEX, '') : lines[i];
    bodyLines.push(rawLine);
    if (scanCodeBlockLine(rawLine, state)) {
      return {
        block: { content: bodyLines.join('\n'), startLine: startIdx + 1, endLine: i + 1 },
        nextIdx: i,
      };
    }
  }
  if (!state.started) return null;
  return {
    block: { content: bodyLines.join('\n'), startLine: startIdx + 1, endLine: lines.length },
    nextIdx: lines.length - 1,
  };
}

export function extractRazorCodeBlocks(lines: readonly string[]): RazorCodeBlock[] {
  const blocks: RazorCodeBlock[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!CODE_BLOCK_START_REGEX.test(lines[i])) continue;
    const collected = collectSingleCodeBlock(lines, i);
    if (collected) {
      blocks.push(collected.block);
      i = collected.nextIdx;
    }
  }
  return blocks;
}

export function isLineInRanges(
  line1Based: number,
  ranges: ReadonlyArray<{ start: number; end: number }>
): boolean {
  return ranges.some((r) => line1Based >= r.start && line1Based <= r.end);
}

export function extractRazorComponentRefs(
  lines: readonly string[],
  codeLineRanges: ReadonlyArray<{ start: number; end: number }>
): string[] {
  const refs = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    if (isLineInRanges(i + 1, codeLineRanges)) continue;
    COMPONENT_TAG_REGEX.lastIndex = 0;
    let match = COMPONENT_TAG_REGEX.exec(lines[i]);
    while (match) {
      if (match[1] && SAFE_IDENTIFIER_REGEX.test(match[1])) refs.add(match[1]);
      match = COMPONENT_TAG_REGEX.exec(lines[i]);
    }
  }
  return [...refs];
}

export function mapBlockFnMetric(
  fn: FunctionMetrics,
  blockStartLine: number,
  boundedLines: readonly string[]
): SymbolSignature {
  const absLine = fn.line !== undefined ? fn.line + blockStartLine - 1 : undefined;
  const sig =
    absLine !== undefined
      ? extractDeclarationSignature(boundedLines, absLine)
      : sanitizeUntrustedSignature(`function ${fn.functionName}()`);
  return {
    name: sanitizeRazorToken(fn.functionName),
    kind: 'function',
    signature: sig,
    exported: fn.visibility === 'public',
    ...(absLine !== undefined ? { line: absLine } : {}),
  };
}

export function extractSymbolsFromCodeBlock(
  relativePath: string,
  block: RazorCodeBlock,
  boundedLines: readonly string[]
): SymbolSignature[] {
  const offset = block.startLine - 1;
  const blockTypes = extractTypeSymbols(block.content, '.cs').map((sym) =>
    sym.line !== undefined ? { ...sym, line: sym.line + offset } : sym
  );
  const blockFns = extractFunctionsPolyglot(block.content, `${relativePath}.cs`)
    .filter((fn) => Boolean(fn.functionName) && fn.functionName !== 'main_module')
    .map((fn) => mapBlockFnMetric(fn, block.startLine, boundedLines));
  return [...blockTypes, ...blockFns];
}

export function buildComponentSymbol(relativePath: string): SymbolSignature[] {
  const ext = path.extname(relativePath).toLowerCase();
  const baseName = path.basename(relativePath, ext);
  if (ext !== '.razor' || !SIMPLE_COMPONENT_NAME_REGEX.test(baseName)) return [];
  return [
    {
      name: baseName,
      kind: 'class',
      signature: sanitizeUntrustedSignature(`component ${baseName}`),
      exported: true,
      line: 1,
    },
  ];
}

export function extractRazorFile(
  relativePath: string,
  boundedLines: readonly string[]
): AdapterExtractResult {
  const directives = extractRazorDirectives(boundedLines);
  const codeBlocks = extractRazorCodeBlocks(boundedLines);
  const ranges = codeBlocks.map((b) => ({ start: b.startLine, end: b.endLine }));
  const componentRefs = extractRazorComponentRefs(boundedLines, ranges);
  const codeSymbols = codeBlocks.flatMap((block) =>
    extractSymbolsFromCodeBlock(relativePath, block, boundedLines)
  );
  return {
    symbols: mergePolyglotSymbols([...buildComponentSymbol(relativePath), ...directives.symbols], codeSymbols),
    imports: [...new Set([...directives.imports, ...componentRefs])],
    extractor: 'polyglot-scanner',
  };
}
