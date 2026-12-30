/**
 * AI-SDLC: Fail-Closed Safe YAML Pre-Lexer & Frontmatter Parser
 * Cites: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING, TSK-083-02
 */

import yaml from 'js-yaml';
import { formatRfc6901Pointer, type PdacDiagnostic } from './diagnostics.js';

export const MAX_YAML_FRONTMATTER_BYTES = 256 * 1024;
const POISONED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const BLOCK_SCALAR_RE = /:\s*[|>][+-]?\d*\s*(?:#.*)?$/;
const MERGE_KEY_RE = /(?:^|[\s{,])<<\s*:/;
const POISONED_LINE_KEY_RE = /^\s*(?:-\s+)?(?:['"]?)(__proto__|constructor|prototype)(?:['"]?)\s*:/;

export interface SafeYamlParseResult {
  ok: boolean;
  data?: Record<string, unknown>;
  body?: string;
  diagnostics: PdacDiagnostic[];
}

export function makeYamlDiag(file: string, message: string, line?: number, field?: string): PdacDiagnostic {
  return { code: 'PRODUCT001', severity: 'error', file, message, line, field };
}

export function advanceQuotedIndex(line: string, i: number, quote: '"' | "'"): { nextIndex: number; closed: boolean } {
  const ch = line[i];
  if (quote === '"' && ch === '\\') return { nextIndex: i + 1, closed: false };
  if (quote === "'" && ch === "'" && line[i + 1] === "'") return { nextIndex: i + 1, closed: false };
  return { nextIndex: i, closed: ch === quote };
}

export function stripUnquotedCommentAndQuotes(line: string): string {
  let out = '';
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i++) {
    if (quote) {
      const step = advanceQuotedIndex(line, i, quote);
      i = step.nextIndex;
      if (step.closed) quote = null;
      continue;
    }
    const ch = line[i];
    if (ch === '"' || ch === "'") { quote = ch; out += ' '; continue; }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) break;
    out += ch;
  }
  return out;
}

export function detectStructuralHazards(unquoted: string, file: string, lineNum: number): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  if (MERGE_KEY_RE.test(unquoted)) {
    diags.push(makeYamlDiag(file, 'Disallowed YAML merge key "<<:"', lineNum));
  }
  if (/(?:^|[\s:,\-[{])&[^\s,[\]{}]+/.test(unquoted)) {
    diags.push(makeYamlDiag(file, 'Disallowed YAML anchor "&"', lineNum));
  }
  if (/(?:^|[\s:,\-[{])\*[^\s,[\]{}]+/.test(unquoted)) {
    diags.push(makeYamlDiag(file, 'Disallowed YAML alias "*"', lineNum));
  }
  if (/(?:^|[\s:,\-[{])!{1,2}[A-Za-z0-9_<>:-]+/.test(unquoted)) {
    diags.push(makeYamlDiag(file, 'Disallowed YAML tag "!"', lineNum));
  }
  return diags;
}

export function lineIndent(line: string): number {
  const m = line.match(/^(\s*)/);
  return m ? m[1].length : 0;
}

/**
 * Fail-closed YAML pre-lexer (< 256 KiB): rejects structural anchors, aliases,
 * custom tags, merge keys, and prototype-pollution keys before yaml.load.
 */
export function scanSafeYamlPreLexer(rawYaml: string, file = 'unknown'): PdacDiagnostic[] {
  if (Buffer.byteLength(rawYaml, 'utf8') > MAX_YAML_FRONTMATTER_BYTES) {
    return [makeYamlDiag(file, `YAML exceeds ${MAX_YAML_FRONTMATTER_BYTES} byte limit`)];
  }
  const diags: PdacDiagnostic[] = [];
  const lines = rawYaml.split(/\r?\n/);
  let blockBaseIndent: number | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const indent = lineIndent(line);
    if (blockBaseIndent !== null) {
      if (line.trim() === '' || indent > blockBaseIndent) continue;
      blockBaseIndent = null;
    }
    if (POISONED_LINE_KEY_RE.test(line)) {
      diags.push(makeYamlDiag(file, 'Disallowed prototype-pollution key in YAML', i + 1));
    }
    const unquoted = stripUnquotedCommentAndQuotes(line);
    diags.push(...detectStructuralHazards(unquoted, file, i + 1));
    if (BLOCK_SCALAR_RE.test(unquoted)) {
      blockBaseIndent = indent;
    }
  }
  return diags;
}

export function findPoisonedKeys(
  value: unknown,
  file: string,
  segments: Array<string | number> = []
): PdacDiagnostic[] {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) => findPoisonedKeys(item, file, [...segments, idx]));
  }
  const diags: PdacDiagnostic[] = [];
  for (const key of Object.getOwnPropertyNames(value)) {
    const nextSegs = [...segments, key];
    if (POISONED_KEYS.has(key)) {
      diags.push(makeYamlDiag(file, `Disallowed prototype-pollution key '${key}'`, undefined, formatRfc6901Pointer(nextSegs)));
    } else {
      const desc = Object.getOwnPropertyDescriptor(value, key);
      if (desc) diags.push(...findPoisonedKeys(desc.value, file, nextSegs));
    }
  }
  return diags;
}

export function formatSafeYamlError(err: unknown): { message: string; line?: number } {
  if (err && typeof err === 'object') {
    const rec = err as { reason?: unknown; mark?: { line?: unknown } };
    const line = typeof rec.mark?.line === 'number' ? rec.mark.line + 1 : undefined;
    if (typeof rec.reason === 'string' && rec.reason.trim().length > 0) {
      return { message: `YAML parse error: ${rec.reason.trim()}`, line };
    }
    return { message: 'YAML parse error: malformed syntax', line };
  }
  return { message: 'YAML parse error: malformed syntax' };
}

/**
 * Parses a standalone YAML mapping safely using scanSafeYamlPreLexer + yaml.JSON_SCHEMA.
 */
export function parseSafeYamlObject(rawYaml: string, file = 'unknown'): SafeYamlParseResult {
  const preDiags = scanSafeYamlPreLexer(rawYaml, file);
  if (preDiags.length > 0) return { ok: false, diagnostics: preDiags };

  try {
    const parsed = yaml.load(rawYaml, { schema: yaml.JSON_SCHEMA, json: false });
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, diagnostics: [makeYamlDiag(file, 'YAML root must be a mapping object')] };
    }
    const poisoned = findPoisonedKeys(parsed, file);
    if (poisoned.length > 0) return { ok: false, diagnostics: poisoned };
    return { ok: true, data: parsed as Record<string, unknown>, diagnostics: [] };
  } catch (err: unknown) {
    const { message, line } = formatSafeYamlError(err);
    return { ok: false, diagnostics: [makeYamlDiag(file, message, line)] };
  }
}

export const parseSafeYamlDocument = parseSafeYamlObject;

/**
 * Splits a Markdown document into raw YAML frontmatter and body.
 */
export function splitMarkdownDocument(content: string): { frontmatterRaw: string | null; body: string } {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/);
  if (!match) return { frontmatterRaw: null, body: content };
  return { frontmatterRaw: match[1], body: match[2] ?? '' };
}

/**
 * Extracts and safely parses YAML frontmatter from a Markdown document.
 */
export function parseSafeYamlFrontmatter(content: string, file = 'unknown'): SafeYamlParseResult {
  const { frontmatterRaw, body } = splitMarkdownDocument(content);
  if (frontmatterRaw === null) {
    return { ok: false, body, diagnostics: [makeYamlDiag(file, 'Missing YAML frontmatter block')] };
  }
  const res = parseSafeYamlObject(frontmatterRaw, file);
  return { ...res, body };
}
