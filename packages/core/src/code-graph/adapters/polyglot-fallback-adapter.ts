/**
 * @aisdlc/core — Polyglot Fallback Language Graph Adapter (Linear-Time Anti-ReDoS)
 */

import * as path from 'path';
import { extractFunctionsPolyglot } from '../../verifiers/ast/polyglot-scanner.js';
import { sanitizeControlAndFences } from '../cache/fs-code-graph-cache.js';
import {
  CODE_GRAPH_LIMITS,
  type AdapterExtractResult,
  type LanguageGraphAdapter,
  type SymbolKind,
  type SymbolSignature,
} from '../types.js';
import { extractRazorFile } from './razor-extractor.js';

export const MAX_LINE_CHARS = 4096;

const SUPPORTED_EXTENSIONS = new Set([
  '.java', '.cs', '.razor', '.cshtml', '.py', '.pyi', '.go', '.rs',
  '.c', '.cpp', '.cc', '.cxx', '.h', '.hpp', '.hh',
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts',
]);

const CPP_EXTS = new Set(['.c', '.cpp', '.cc', '.cxx', '.h', '.hpp', '.hh']);
const PY_EXTS = new Set(['.py', '.pyi']);
const JVM_CS_EXTS = new Set(['.java', '.cs']);
const KIND_MAP: Record<string, SymbolKind> = {
  interface: 'interface',
  trait: 'interface',
  struct: 'struct',
  enum: 'enum',
  type: 'type',
};

const GO_TYPE_DECL_REGEX = /^\s*type\s+([A-Za-z_][A-Za-z0-9_]*)\s+(struct|interface)\b/;
const TYPE_DECL_REGEX = /\b(class|interface|struct|enum|trait|type)\s+([A-Za-z_][A-Za-z0-9_]*)/;
const GO_BLOCK_ENTRY_REGEX = /^(?:[A-Za-z_][A-Za-z0-9_]*\s+|\.\s+|_\s+)?"([^"]+)"/;
const GO_SINGLE_IMPORT_REGEX = /^import\s+(?:[A-Za-z_][A-Za-z0-9_]*\s+|\.\s+|_\s+)?"([^"]+)"/;

const GENERAL_IMPORT_PATTERNS: readonly RegExp[] = [
  /^\s*import\s+(?:static\s+)?([A-Za-z0-9_.*]+)\s*;/,
  /^\s*using\s+(?:static\s+)?([A-Za-z0-9_.]+)\s*;/,
  /^\s*#include\s+"([^"]+)"/,
  /^\s*(?:import|export)\s+.*?\bfrom\s+['"]([^'"]+)['"]/,
];

function isCommentLine(trimmed: string): boolean {
  if (trimmed.startsWith('#include')) return false;
  return trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('*') || trimmed.startsWith('/*');
}

const UNTRUSTED_MARKER = '[UNTRUSTED_SRC] ';

export function sanitizeUntrustedSignature(raw: string): string {
  const cleaned = sanitizeControlAndFences(raw, CODE_GRAPH_LIMITS.MAX_SIGNATURE_CHARS);
  return `${UNTRUSTED_MARKER}${cleaned}`.slice(0, CODE_GRAPH_LIMITS.MAX_SIGNATURE_CHARS);
}

export function extractDeclarationSignature(
  boundedLines: readonly string[],
  startLine1Based: number
): string {
  const startIdx = Math.max(0, startLine1Based - 1);
  const parts: string[] = [];
  for (let i = startIdx; i < Math.min(boundedLines.length, startIdx + 5); i++) {
    const line = boundedLines[i].trim();
    if (!line) continue;
    const stopMatch = line.match(/^(.*?)(?:\{|=>|;)/);
    if (stopMatch) {
      if (stopMatch[1].trim()) parts.push(stopMatch[1].trim());
      break;
    }
    if (line.endsWith(':')) {
      parts.push(line.slice(0, -1).trim());
      break;
    }
    parts.push(line);
  }
  return sanitizeUntrustedSignature(parts.join(' '));
}

export function isTypeExported(prefix: string, name: string, ext: string): boolean {
  if (ext === '.go') return /^[A-Z]/.test(name);
  if (ext === '.rs') return /\bpub(?:\s*\([^)]*\))?\b/.test(prefix);
  return /\b(?:export|public)\b/.test(prefix);
}

export function withOptionalLine(sym: SymbolSignature, lineNumber?: number): SymbolSignature {
  return lineNumber !== undefined ? { ...sym, line: lineNumber } : sym;
}

export function parseTypeLine(line: string, ext: string, lineNumber?: number): SymbolSignature | null {
  const signature = sanitizeUntrustedSignature(line.trim().replace(/\{.*$/, ''));
  const goMatch = line.match(GO_TYPE_DECL_REGEX);
  if (goMatch) {
    return withOptionalLine(
      { name: goMatch[1], kind: goMatch[2] as SymbolKind, signature, exported: /^[A-Z]/.test(goMatch[1]) },
      lineNumber
    );
  }
  const match = line.match(TYPE_DECL_REGEX);
  if (!match) return null;
  const prefix = line.slice(0, match.index ?? 0);
  if (/[=(,]\s*$/.test(prefix.trim())) return null;
  return withOptionalLine(
    { name: match[2], kind: KIND_MAP[match[1]] ?? 'class', signature, exported: isTypeExported(prefix, match[2], ext) },
    lineNumber
  );
}

export function extractTypeSymbols(content: string, ext = ''): SymbolSignature[] {
  const symbols: SymbolSignature[] = [];
  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.length > MAX_LINE_CHARS || isCommentLine(line.trimStart())) continue;
    const sym = parseTypeLine(line, ext, i + 1);
    if (sym) symbols.push(sym);
  }
  return symbols;
}

export function extractRustLineImports(trimmed: string, imports: Set<string>): void {
  const modMatch = trimmed.match(/^(?:pub(?:\s*\([^)]*\))?\s+)?mod\s+([A-Za-z_][A-Za-z0-9_]*)\s*;/);
  if (modMatch?.[1]) {
    imports.add(`mod::${modMatch[1]}`);
    return;
  }
  const braced = trimmed.match(/^(?:pub(?:\s*\([^)]*\))?\s+)?use\s+([A-Za-z0-9_:]+)::\{([^}]+)\}\s*;/);
  if (braced) {
    for (const rawItem of braced[2].split(',')) {
      const seg = rawItem.trim().split(/\s+as\s+/)[0]?.trim();
      if (seg) imports.add(seg === 'self' ? braced[1] : `${braced[1]}::${seg}`);
    }
    return;
  }
  const simple = trimmed.match(/^(?:pub(?:\s*\([^)]*\))?\s+)?use\s+([A-Za-z0-9_:]+)(?:\s+as\s+[A-Za-z0-9_]+)?\s*;/);
  if (simple?.[1]) imports.add(simple[1]);
}

export function extractPythonLineImports(line: string, imports: Set<string>): boolean {
  const dotsOnly = line.match(/^\s*from\s+(\.+)\s+import\s+([A-Za-z0-9_,\s*]+)/);
  if (dotsOnly) {
    for (const rawItem of dotsOnly[2].split(',')) {
      const name = rawItem.trim().split(/\s+as\s+/)[0]?.trim();
      if (name && name !== '*') imports.add(`${dotsOnly[1]}${name}`);
    }
    return true;
  }
  const fromMod = line.match(/^\s*from\s+(\.*[A-Za-z0-9_.]+)\s+import\b/);
  if (fromMod?.[1]) {
    imports.add(fromMod[1]);
    return true;
  }
  const bareImp = line.match(/^\s*import\s+([A-Za-z0-9_.]+)/);
  if (!bareImp?.[1]) return false;
  imports.add(bareImp[1]);
  return true;
}

export function matchGeneralImport(line: string, imports: Set<string>): void {
  for (const pattern of GENERAL_IMPORT_PATTERNS) {
    const match = line.match(pattern);
    if (match?.[1]) {
      imports.add(match[1]);
      return;
    }
  }
}

export function processImportLine(line: string, imports: Set<string>, state: { inGoBlock: boolean }): void {
  const trimmed = line.trim();
  if (!trimmed || isCommentLine(trimmed)) return;
  if (state.inGoBlock) {
    if (trimmed.startsWith(')')) state.inGoBlock = false;
    else {
      const m = trimmed.match(GO_BLOCK_ENTRY_REGEX);
      if (m?.[1]) imports.add(m[1]);
    }
    return;
  }
  if (/^import\s*\($/.test(trimmed)) {
    state.inGoBlock = true;
    return;
  }
  const goSingle = trimmed.match(GO_SINGLE_IMPORT_REGEX);
  if (goSingle?.[1]) {
    imports.add(goSingle[1]);
    return;
  }
  extractRustLineImports(trimmed, imports);
  if (!extractPythonLineImports(line, imports)) matchGeneralImport(line, imports);
}

export function extractPolyglotImports(content: string): string[] {
  const imports = new Set<string>();
  const state = { inGoBlock: false };
  for (const line of content.split('\n')) {
    if (line.length <= MAX_LINE_CHARS) processImportLine(line, imports, state);
  }
  return [...imports];
}

export function isFunctionExported(fnName: string, ext: string, boundedLines: readonly string[]): boolean {
  if (ext === '.go') return /^[A-Z]/.test(fnName);
  if (PY_EXTS.has(ext)) return !fnName.startsWith('_');
  if (ext === '.rs') {
    return boundedLines.some((l) => l.includes(`fn ${fnName}`) && /\bpub(?:\s*\([^)]*\))?\s+/.test(l));
  }
  if (JVM_CS_EXTS.has(ext)) {
    return boundedLines.some((l) => l.includes(`${fnName}(`) && /\bpublic\b/.test(l));
  }
  if (CPP_EXTS.has(ext)) {
    return !boundedLines.some((l) => l.includes(`${fnName}(`) && /\bstatic\b/.test(l));
  }
  return true;
}

export function mergePolyglotSymbols(typeSymbols: SymbolSignature[], fnSymbols: SymbolSignature[]): SymbolSignature[] {
  const seen = new Set<string>();
  const combined: SymbolSignature[] = [];
  for (const sym of [...typeSymbols, ...fnSymbols]) {
    if (seen.has(sym.name)) continue;
    seen.add(sym.name);
    combined.push(sym);
    if (combined.length >= CODE_GRAPH_LIMITS.MAX_SYMBOLS_PER_NODE) break;
  }
  return combined;
}

export function mapFnMetricToSymbol(
  fn: { functionName: string; line?: number; visibility?: string },
  ext: string,
  boundedLines: readonly string[]
): SymbolSignature {
  const signature =
    fn.line !== undefined
      ? extractDeclarationSignature(boundedLines, fn.line)
      : sanitizeUntrustedSignature(`function ${fn.functionName}()`);
  const exported =
    fn.visibility !== undefined
      ? fn.visibility === 'public'
      : isFunctionExported(fn.functionName, ext, boundedLines);
  return withOptionalLine({ name: fn.functionName, kind: 'function', signature, exported }, fn.line);
}

export function extractPolyglotFileSync(relativePath: string, content: string): AdapterExtractResult {
  const ext = path.extname(relativePath).toLowerCase();
  const boundedLines = content.split('\n').map((l) => (l.length <= MAX_LINE_CHARS ? l : ''));
  if (ext === '.razor' || ext === '.cshtml') return extractRazorFile(relativePath, boundedLines);
  const safeContent = boundedLines.join('\n');
  const fnSymbols = extractFunctionsPolyglot(safeContent, relativePath)
    .filter((fn) => Boolean(fn.functionName) && fn.functionName !== 'main_module')
    .map((fn) => mapFnMetricToSymbol(fn, ext, boundedLines));
  return {
    symbols: mergePolyglotSymbols(extractTypeSymbols(safeContent, ext), fnSymbols),
    imports: extractPolyglotImports(content),
    extractor: 'polyglot-scanner',
  };
}

export class PolyglotFallbackAdapter implements LanguageGraphAdapter {
  readonly id = 'polyglot-scanner';

  supports(relativePath: string): boolean {
    return SUPPORTED_EXTENSIONS.has(path.extname(relativePath).toLowerCase());
  }

  async extract(_repoRoot: string, relativePath: string, content: string): Promise<AdapterExtractResult> {
    return extractPolyglotFileSync(relativePath, content);
  }
}
