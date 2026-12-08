/**
 * AI-SDLC: ReDoS-Safe 5-Language Gherkin Step Definition Verifier (AISDLC005)
 * Cites: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION, SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING, PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION, TSK-084-02
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { ParsedScenarioBlock, parseFeatureDocument } from './bdd-runner.js';
import { escapeRegExp } from './gherkin-language-resolver.js';

export type StepVerifierLanguage = 'typescript' | 'python' | 'go' | 'rust' | 'csharp';
export type StepBindingDefectKind = 'undefined' | 'ambiguous' | 'pending' | 'unsafe-regex';

export interface ParsedStepDefinition {
  pattern: string;
  isRegex: boolean;
  isPending: boolean;
  isUnsafeRegex: boolean;
}

export interface StepBindingDiagnostic {
  code: 'AISDLC005';
  severity: 'error';
  file: string;
  step: string;
  language: StepVerifierLanguage;
  classification: StepBindingDefectKind;
  message: string;
}

export interface VerifyFeatureStepBindingsOptions {
  rootDir: string;
  featurePath: string;
  stepFilePath: string;
  language: StepVerifierLanguage;
}

const MAX_REGEX_LENGTH = 512;
const MAX_STEP_TEXT_LENGTH = 2048;
const MAX_BRACE_REPEAT = 32;

interface GroupFrame {
  hasQuantifier: boolean;
  hasAlternation: boolean;
}

interface QuantifierScan {
  endIdx: number;
  unbounded: boolean;
  valid: boolean;
}

export function parseBraceQuantifier(pattern: string, openIdx: number): QuantifierScan {
  const closeIdx = pattern.indexOf('}', openIdx + 1);
  if (closeIdx === -1) return { endIdx: openIdx, unbounded: false, valid: true };
  const inner = pattern.slice(openIdx + 1, closeIdx);
  const match = /^(\d+)(?:,(\d*))?$/.exec(inner);
  if (!match) return { endIdx: openIdx, unbounded: false, valid: true };
  const min = Number(match[1]);
  const hasComma = match[2] !== undefined;
  if (!hasComma) {
    return { endIdx: closeIdx, unbounded: false, valid: min <= MAX_BRACE_REPEAT };
  }
  if (match[2] === '') {
    return { endIdx: closeIdx, unbounded: true, valid: true };
  }
  const max = Number(match[2]);
  return { endIdx: closeIdx, unbounded: false, valid: max <= MAX_BRACE_REPEAT && max >= min };
}

export function scanTrailingQuantifier(pattern: string, idx: number, isGroup: boolean): QuantifierScan | null {
  if (idx >= pattern.length) return null;
  const ch = pattern[idx];
  if (ch === '+' || ch === '*') {
    return { endIdx: idx, unbounded: true, valid: true };
  }
  if (ch === '?') {
    return { endIdx: idx, unbounded: false, valid: true };
  }
  if (ch === '{') {
    const brace = parseBraceQuantifier(pattern, idx);
    if (brace.endIdx === idx) return null;
    if (!brace.valid || (isGroup && brace.unbounded)) {
      return { endIdx: brace.endIdx, unbounded: brace.unbounded, valid: false };
    }
    return brace;
  }
  return null;
}

export function consumeCharClass(pattern: string, startIdx: number): number {
  let i = startIdx + 1;
  if (i < pattern.length && pattern[i] === '^') i++;
  if (i < pattern.length && pattern[i] === ']') i++;
  while (i < pattern.length) {
    if (pattern[i] === '\\') {
      i += 2;
      continue;
    }
    if (pattern[i] === ']') return i;
    i++;
  }
  return pattern.length - 1;
}

export function isLookaroundPrefix(pattern: string, openParenIdx: number): boolean {
  if (pattern[openParenIdx + 1] !== '?') return false;
  const rest = pattern.slice(openParenIdx + 2, openParenIdx + 4);
  return rest.startsWith('=') || rest.startsWith('!') || rest === '<=' || rest === '<!';
}

export function skipGroupHeader(pattern: string, openParenIdx: number): number {
  if (pattern[openParenIdx + 1] !== '?') return openParenIdx;
  if (pattern[openParenIdx + 2] === ':') return openParenIdx + 2;
  if (pattern[openParenIdx + 2] === '<') {
    const end = pattern.indexOf('>', openParenIdx + 3);
    if (end !== -1) return end;
  }
  return openParenIdx;
}

export function isUnsafeEscape(pattern: string, slashIdx: number): boolean {
  const next = pattern[slashIdx + 1];
  if (!next) return false;
  if (next >= '1' && next <= '9') return true;
  return next === 'k' && pattern[slashIdx + 2] === '<';
}

interface ScannerState {
  stack: GroupFrame[];
  consecutiveUnbounded: number;
}

export function applyQuantifierToState(
  pattern: string,
  atomEndIdx: number,
  isGroup: boolean,
  group: GroupFrame | undefined,
  state: ScannerState
): { nextIdx: number; safe: boolean } {
  const q = scanTrailingQuantifier(pattern, atomEndIdx + 1, isGroup);
  if (!q) {
    state.consecutiveUnbounded = 0;
    return { nextIdx: atomEndIdx + 1, safe: true };
  }
  if (!q.valid) return { nextIdx: q.endIdx + 1, safe: false };
  if (isGroup && group && (group.hasQuantifier || group.hasAlternation)) {
    return { nextIdx: q.endIdx + 1, safe: false };
  }
  if (state.stack.length > 0) {
    state.stack[state.stack.length - 1].hasQuantifier = true;
  }
  state.consecutiveUnbounded = q.unbounded ? state.consecutiveUnbounded + 1 : 0;
  if (state.consecutiveUnbounded > 2) return { nextIdx: q.endIdx + 1, safe: false };
  return { nextIdx: q.endIdx + 1, safe: true };
}

export function handleParenStep(
  pattern: string,
  i: number,
  ch: string,
  state: ScannerState
): { nextIdx: number; safe: boolean } {
  if (ch === '(') {
    if (isLookaroundPrefix(pattern, i)) return { nextIdx: i + 2, safe: false };
    state.stack.push({ hasQuantifier: false, hasAlternation: false });
    state.consecutiveUnbounded = 0;
    return { nextIdx: skipGroupHeader(pattern, i) + 1, safe: true };
  }
  const popped = state.stack.pop();
  return applyQuantifierToState(pattern, i, true, popped, state);
}

export function stepRegexScanner(pattern: string, i: number, state: ScannerState): { nextIdx: number; safe: boolean } {
  const ch = pattern[i];
  if (ch === '\\') {
    if (isUnsafeEscape(pattern, i)) return { nextIdx: i + 2, safe: false };
    return applyQuantifierToState(pattern, Math.min(i + 1, pattern.length - 1), false, undefined, state);
  }
  if (ch === '[') {
    return applyQuantifierToState(pattern, consumeCharClass(pattern, i), false, undefined, state);
  }
  if (ch === '(' || ch === ')') {
    return handleParenStep(pattern, i, ch, state);
  }
  if (ch === '|' && state.stack.length > 0) {
    state.stack[state.stack.length - 1].hasAlternation = true;
    state.consecutiveUnbounded = 0;
    return { nextIdx: i + 1, safe: true };
  }
  return applyQuantifierToState(pattern, i, false, undefined, state);
}

/** Linear O(n) single-pass parenthesis-stack scanner rejecting ReDoS-prone regex patterns. */
export function isSafeStepRegex(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > MAX_REGEX_LENGTH) {
    return false;
  }
  const state: ScannerState = { stack: [], consecutiveUnbounded: 0 };
  let i = 0;
  while (i < pattern.length) {
    const step = stepRegexScanner(pattern, i, state);
    if (!step.safe) return false;
    i = step.nextIdx;
  }
  if (state.stack.length > 0) return false;
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
}

export function stripCommentsForPendingCheck(body: string, language: StepVerifierLanguage): string {
  if (language === 'python') {
    return body.replace(/#[^\r\n]*/g, '').trim();
  }
  return body
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\r\n]*/g, '')
    .trim();
}

const PENDING_MARKER_BY_LANG: Readonly<Record<StepVerifierLanguage, RegExp[]>> = {
  typescript: [
    /\bRED:\s*Step not implemented\b/,
    /\bStep not implemented\b/,
    /\bPendingStepException\b/,
    /\breturn\s+['"]pending['"]/,
    /\bcallback\s*\(\s*null\s*,\s*['"]pending['"]\s*\)/,
    /\/\/\s*TODO\b/i,
  ],
  python: [/\bNotImplementedError\b/, /\bRED:\s*Step not implemented\b/, /#\s*TODO\b/i],
  go: [/\bgodog\.ErrPending\b/, /\bErrPending\b/, /\/\/\s*TODO\b/i],
  rust: [/\btodo!\s*\(/, /\bunimplemented!\s*\(/, /\bRED:\s*Step not implemented\b/, /\/\/\s*TODO\b/i],
  csharp: [/\bNotImplementedException\b/, /\bPendingStepException\b/, /\/\/\s*TODO\b/i],
};

export function isPendingBody(rawBody: string, language: StepVerifierLanguage): boolean {
  if (PENDING_MARKER_BY_LANG[language].some((re) => re.test(rawBody))) {
    return true;
  }
  const stripped = stripCommentsForPendingCheck(rawBody, language);
  if (!stripped) return true;
  if (language === 'python') return stripped === 'pass' || stripped === '...';
  if (language === 'go') return /^return\s+nil\s*;?$/.test(stripped);
  return /^return(?:\s+undefined)?\s*;?$/.test(stripped);
}

export function extractBalancedBlock(content: string, openIdx: number, openChar: string, closeChar: string): { body: string; endIdx: number } {
  let depth = 0;
  let i = openIdx;
  while (i < content.length) {
    const ch = content[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      i = skipStringLiteral(content, i, ch);
      continue;
    }
    if (ch === openChar) depth++;
    else if (ch === closeChar && --depth === 0) {
      return { body: content.slice(openIdx + 1, i), endIdx: i + 1 };
    }
    i++;
  }
  return { body: content.slice(openIdx + 1), endIdx: content.length };
}

export function skipStringLiteral(content: string, startIdx: number, quote: string): number {
  let i = startIdx + 1;
  while (i < content.length) {
    if (content[i] === '\\' && quote !== '`') {
      i += 2;
      continue;
    }
    if (content[i] === quote) return i + 1;
    i++;
  }
  return content.length;
}

export function parseQuotedPattern(raw: string): { pattern: string; isRegex: boolean } | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && trimmed.lastIndexOf('/') > 0) {
    const last = trimmed.lastIndexOf('/');
    return { pattern: trimmed.slice(1, last), isRegex: true };
  }
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return { pattern: trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'"), isRegex: false };
  }
  if (trimmed.startsWith('`') && trimmed.endsWith('`')) {
    return { pattern: trimmed.slice(1, -1), isRegex: true };
  }
  return null;
}

export function buildStepDef(pattern: string, isRegex: boolean, body: string, language: StepVerifierLanguage): ParsedStepDefinition {
  const unsafe = isRegex ? !isSafeStepRegex(pattern) : false;
  return {
    pattern,
    isRegex,
    isPending: unsafe ? false : isPendingBody(body, language),
    isUnsafeRegex: unsafe,
  };
}

export function extractTsArrowOrFnBody(content: string, afterCommaIdx: number): string {
  const braceIdx = content.indexOf('{', afterCommaIdx);
  const parenEnd = content.indexOf(')', afterCommaIdx);
  if (braceIdx !== -1 && (parenEnd === -1 || braceIdx < parenEnd + 20)) {
    return extractBalancedBlock(content, braceIdx, '{', '}').body;
  }
  const arrowIdx = content.indexOf('=>', afterCommaIdx);
  if (arrowIdx !== -1) {
    const end = content.indexOf('\n', arrowIdx);
    return content.slice(arrowIdx + 2, end === -1 ? content.length : end).trim();
  }
  return '';
}

export function parseTsStepSpecsFallback(content: string): ParsedStepDefinition[] {
  const defs: ParsedStepDefinition[] = [];
  const specsMatch = /const\s+STEP_SPECS[\s\S]*?=\s*\[([\s\S]*?)\];/.exec(content);
  if (!specsMatch) return defs;
  const registerMatch = /export\s+function\s+registerSteps[\s\S]*?\{([\s\S]*)\}/.exec(content);
  const loopPending = registerMatch ? isPendingBody(registerMatch[1], 'typescript') : true;
  const entryRe = /\[\s*['"](?:given|when|then)['"]\s*,\s*(\/(?:\\\/|[^/\r\n])+\/[gimsuy]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*\]/g;
  let m: RegExpExecArray | null;
  while ((m = entryRe.exec(specsMatch[1])) !== null) {
    const parsed = parseQuotedPattern(m[1]);
    if (parsed) {
      const unsafe = parsed.isRegex ? !isSafeStepRegex(parsed.pattern) : false;
      defs.push({ pattern: parsed.pattern, isRegex: parsed.isRegex, isPending: loopPending, isUnsafeRegex: unsafe });
    }
  }
  return defs;
}

export function parseTsSteps(content: string): ParsedStepDefinition[] {
  const defs: ParsedStepDefinition[] = [];
  const callRe = /(?:registry\.(?:given|when|then|register)|(?:Given|When|Then))\s*\(\s*(\/(?:\\\/|[^/\r\n])+\/[gimsuy]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*,/g;
  let m: RegExpExecArray | null;
  while ((m = callRe.exec(content)) !== null) {
    const parsed = parseQuotedPattern(m[1]);
    if (!parsed) continue;
    const body = extractTsArrowOrFnBody(content, m.index + m[0].length);
    defs.push(buildStepDef(parsed.pattern, parsed.isRegex, body, 'typescript'));
  }
  return defs.length > 0 ? defs : parseTsStepSpecsFallback(content);
}

export function extractPythonFunctionBody(lines: string[], defLineIdx: number): string {
  const defLine = lines[defLineIdx] ?? '';
  const defIndent = defLine.search(/\S/);
  const bodyLines: string[] = [];
  for (let i = defLineIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const indent = line.search(/\S/);
    if (indent <= defIndent) break;
    bodyLines.push(line.trim());
  }
  return bodyLines.join('\n');
}

export function parsePySteps(content: string): ParsedStepDefinition[] {
  const defs: ParsedStepDefinition[] = [];
  const lines = content.split(/\r?\n/);
  const decRe = /^\s*@(?:given|when|then)\s*\(\s*(?:parsers\.(?:re|parse)\(\s*r?)?(["'])(.+?)\1/;
  for (let i = 0; i < lines.length; i++) {
    const m = decRe.exec(lines[i]);
    if (!m) continue;
    const isRegex = lines[i].includes('parsers.re(');
    let defIdx = i + 1;
    while (defIdx < lines.length && !/^\s*(?:async\s+)?def\s+/.test(lines[defIdx])) defIdx++;
    const body = defIdx < lines.length ? extractPythonFunctionBody(lines, defIdx) : '';
    defs.push(buildStepDef(m[2], isRegex, body, 'python'));
  }
  return defs;
}

export function parseGoSteps(content: string): ParsedStepDefinition[] {
  const defs: ParsedStepDefinition[] = [];
  const stepRe = /ctx\.Step\s*\(\s*(`[^`]*`|"(?:\\.|[^"\\])*")\s*,\s*func\s*\([^)]*\)[^{]*\{/g;
  let m: RegExpExecArray | null;
  while ((m = stepRe.exec(content)) !== null) {
    const parsed = parseQuotedPattern(m[1]);
    if (!parsed) continue;
    const openBrace = m.index + m[0].length - 1;
    const { body } = extractBalancedBlock(content, openBrace, '{', '}');
    defs.push(buildStepDef(parsed.pattern, true, body, 'go'));
  }
  return defs;
}

export function parseRsSteps(content: string): ParsedStepDefinition[] {
  const defs: ParsedStepDefinition[] = [];
  const attrRe = /#\[(?:given|when|then)\s*\(\s*(?:(regex|expr)\s*=\s*)?r?#?"((?:\\.|[^"\\])*)"#?\s*\)\][\s\S]*?fn\s+[A-Za-z0-9_]+\s*\([^)]*\)[^{]*\{/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(content)) !== null) {
    const isRegex = m[1] === 'regex';
    const openBrace = m.index + m[0].length - 1;
    const { body } = extractBalancedBlock(content, openBrace, '{', '}');
    defs.push(buildStepDef(m[2], isRegex, body, 'rust'));
  }
  return defs;
}

export function parseCsSteps(content: string): ParsedStepDefinition[] {
  const defs: ParsedStepDefinition[] = [];
  const attrRe = /\[(?:Given|When|Then)\s*\(\s*(@"[^"]*(?:""[^"]*)*"|"(?:\\.|[^"\\])*")\s*\)\][^{;=>]*(?:=>([^;]+);|\{)/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(content)) !== null) {
    const rawLit = m[1];
    const pattern = rawLit.startsWith('@"')
      ? rawLit.slice(2, -1).replace(/""/g, '"')
      : rawLit.slice(1, -1).replace(/\\"/g, '"');
    const body = m[2] !== undefined ? m[2] : extractBalancedBlock(content, m.index + m[0].length - 1, '{', '}').body;
    const isRegex = pattern.startsWith('^') || pattern.endsWith('$');
    defs.push(buildStepDef(pattern, isRegex, body, 'csharp'));
  }
  return defs;
}

/** Parses step definitions and pending/ReDoS metadata across all 5 supported languages. */
export function parsePolyglotStepDefinitions(
  content: string,
  language: StepVerifierLanguage
): ParsedStepDefinition[] {
  switch (language) {
    case 'typescript':
      return parseTsSteps(content);
    case 'python':
      return parsePySteps(content);
    case 'go':
      return parseGoSteps(content);
    case 'rust':
      return parseRsSteps(content);
    case 'csharp':
      return parseCsSteps(content);
  }
}

export function expandScenarioSteps(scenario: ParsedScenarioBlock): string[] {
  if (!scenario.isOutline || scenario.examples.length === 0) {
    return scenario.steps.map((s) => s.text);
  }
  const expanded: string[] = [];
  for (const row of scenario.examples) {
    for (const step of scenario.steps) {
      let text = step.text;
      for (const [key, val] of Object.entries(row)) {
        text = text.replace(new RegExp(`<${escapeRegExp(key)}>`, 'g'), val);
      }
      expanded.push(text);
    }
  }
  return expanded;
}

export function cucumberExprToRegex(expr: string): RegExp {
  const tokens: string[] = [];
  const tokenized = expr.replace(/\{[^}]+\}/g, (m) => {
    const idx = tokens.length;
    tokens.push(m);
    return `__CE_${idx}__`;
  });
  let escaped = escapeRegExp(tokenized);
  for (let i = 0; i < tokens.length; i++) {
    const rep = tokens[i] === '{int}' ? '(-?\\d+)' : '(.+?)';
    escaped = escaped.replace(`__CE_${i}__`, rep);
  }
  return new RegExp(`^${escaped}$`);
}

export function definitionMatchesStep(def: ParsedStepDefinition, stepText: string): boolean {
  if (def.isUnsafeRegex || stepText.length > MAX_STEP_TEXT_LENGTH) return false;
  if (def.isRegex) {
    return new RegExp(def.pattern).test(stepText);
  }
  if (def.pattern === stepText) return true;
  if (/\{[^}]+\}/.test(def.pattern)) {
    return cucumberExprToRegex(def.pattern).test(stepText);
  }
  return false;
}

export function makeDiagnostic(
  relFile: string,
  step: string,
  language: StepVerifierLanguage,
  classification: StepBindingDefectKind,
  message: string
): StepBindingDiagnostic {
  return { code: 'AISDLC005', severity: 'error', file: relFile, step, language, classification, message };
}

export function collectExpandedSteps(featureContent: string): string[] {
  const doc = parseFeatureDocument(featureContent);
  const all = [
    ...doc.backgroundSteps.map((s) => s.text),
    ...doc.scenarios.flatMap((s) => expandScenarioSteps(s)),
  ];
  return Array.from(new Set(all));
}

/** Verifies 1:1 paired step bindings for a `.feature` file against its polyglot step definition file. */
export function verifyFeatureStepBindings(options: VerifyFeatureStepBindingsOptions): StepBindingDiagnostic[] {
  const relFile = path.relative(options.rootDir, options.stepFilePath).replace(/\\/g, '/');
  if (!fs.existsSync(options.stepFilePath)) return [];

  const stepContent = fs.readFileSync(options.stepFilePath, 'utf-8');
  const featureContent = fs.readFileSync(options.featurePath, 'utf-8');
  const defs = parsePolyglotStepDefinitions(stepContent, options.language);
  const diags: StepBindingDiagnostic[] = [];

  for (const def of defs) {
    if (def.isUnsafeRegex) {
      diags.push(
        makeDiagnostic(relFile, def.pattern, options.language, 'unsafe-regex', `Unsafe ReDoS-prone step regex rejected: ${def.pattern}`)
      );
    }
  }

  for (const stepText of collectExpandedSteps(featureContent)) {
    const matches = defs.filter((d) => definitionMatchesStep(d, stepText));
    if (matches.length === 0) {
      diags.push(makeDiagnostic(relFile, stepText, options.language, 'undefined', `Undefined step binding: ${stepText}`));
    } else if (matches.length > 1) {
      diags.push(makeDiagnostic(relFile, stepText, options.language, 'ambiguous', `Ambiguous step binding (${matches.length} matches): ${stepText}`));
    } else if (matches[0].isPending) {
      diags.push(makeDiagnostic(relFile, stepText, options.language, 'pending', `Pending or empty step body: ${stepText}`));
    }
  }
  return diags;
}
