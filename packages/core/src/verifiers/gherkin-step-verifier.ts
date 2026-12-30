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
const MAX_REPEATING_QUANTIFIERS = 6;

interface GroupFrame {
  hasQuantifier: boolean;
  hasAlternation: boolean;
}

interface QuantifierScan {
  endIdx: number;
  unbounded: boolean;
  nullable: boolean;
  repeating: boolean;
  valid: boolean;
}

export function consumeQuantifierModifier(pattern: string, endIdx: number): number {
  const next = pattern[endIdx + 1];
  return next === '?' || next === '+' ? endIdx + 1 : endIdx;
}

export function makeBraceScan(endIdx: number, min: number, maxStr: string | undefined): QuantifierScan {
  if (maxStr === undefined) {
    return { endIdx, unbounded: false, nullable: min === 0, repeating: false, valid: min <= MAX_BRACE_REPEAT };
  }
  if (maxStr === '') {
    return { endIdx, unbounded: true, nullable: min === 0, repeating: true, valid: true };
  }
  const max = Number(maxStr);
  return { endIdx, unbounded: false, nullable: min === 0, repeating: max > 1 && max !== min, valid: max <= MAX_BRACE_REPEAT && max >= min };
}

export function parseBraceQuantifier(pattern: string, openIdx: number): QuantifierScan {
  const closeIdx = pattern.indexOf('}', openIdx + 1);
  if (closeIdx === -1) return { endIdx: openIdx, unbounded: false, nullable: false, repeating: false, valid: true };
  const match = /^(\d+)(?:,(\d*))?$/.exec(pattern.slice(openIdx + 1, closeIdx));
  if (!match) return { endIdx: openIdx, unbounded: false, nullable: false, repeating: false, valid: true };
  return makeBraceScan(closeIdx, Number(match[1]), match[2]);
}

export function scanTrailingQuantifier(pattern: string, idx: number, isGroup: boolean): QuantifierScan | null {
  if (idx >= pattern.length) return null;
  const ch = pattern[idx];
  if (ch === '+' || ch === '*') {
    const endIdx = consumeQuantifierModifier(pattern, idx);
    return { endIdx, unbounded: true, nullable: ch === '*', repeating: true, valid: true };
  }
  if (ch === '?') {
    const endIdx = consumeQuantifierModifier(pattern, idx);
    return { endIdx, unbounded: false, nullable: true, repeating: false, valid: true };
  }
  if (ch === '{') {
    const brace = parseBraceQuantifier(pattern, idx);
    if (brace.endIdx === idx) return null;
    const endIdx = consumeQuantifierModifier(pattern, brace.endIdx);
    if (!brace.valid || (isGroup && brace.unbounded)) {
      return { ...brace, endIdx, valid: false };
    }
    return { ...brace, endIdx };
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
  consecutiveRepeating: number;
  totalRepeating: number;
}

export function updateRepeatingCounts(q: QuantifierScan, state: ScannerState): boolean {
  if (q.repeating) {
    state.consecutiveRepeating += 1;
    state.totalRepeating += 1;
    return state.consecutiveRepeating <= 2 && state.totalRepeating <= MAX_REPEATING_QUANTIFIERS;
  }
  if (!q.nullable) {
    state.consecutiveRepeating = 0;
  }
  return true;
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
    state.consecutiveRepeating = 0;
    return { nextIdx: atomEndIdx + 1, safe: true };
  }
  const groupBad = isGroup && group && (group.hasQuantifier || group.hasAlternation);
  if (!q.valid || groupBad) return { nextIdx: q.endIdx + 1, safe: false };
  if (state.stack.length > 0) state.stack[state.stack.length - 1].hasQuantifier = true;
  return { nextIdx: q.endIdx + 1, safe: updateRepeatingCounts(q, state) };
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
    state.consecutiveRepeating = 0;
    return { nextIdx: skipGroupHeader(pattern, i) + 1, safe: true };
  }
  const popped = state.stack.pop();
  if (popped && state.stack.length > 0) {
    if (popped.hasQuantifier) state.stack[state.stack.length - 1].hasQuantifier = true;
    if (popped.hasAlternation) state.stack[state.stack.length - 1].hasAlternation = true;
  }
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
    state.consecutiveRepeating = 0;
    return { nextIdx: i + 1, safe: true };
  }
  return applyQuantifierToState(pattern, i, false, undefined, state);
}

/** Linear O(n) single-pass parenthesis-stack scanner rejecting ReDoS-prone regex patterns. */
export function isSafeStepRegex(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > MAX_REGEX_LENGTH) {
    return false;
  }
  const state: ScannerState = { stack: [], consecutiveRepeating: 0, totalRepeating: 0 };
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

const TAUTOLOGICAL_BODY_BY_LANG: Readonly<Record<StepVerifierLanguage, RegExp[]>> = {
  typescript: [
    /^expect\s*\(\s*(?:true|1|false)\s*\)\s*\.\s*(?:toBe|toEqual|toStrictEqual)\s*\(\s*(?:true|1|false)\s*\)\s*;?$/,
    /^expect\s*\(\s*true\s*\)\s*\.\s*toBeTruthy\s*\(\s*\)\s*;?$/,
    /^assert(?:\.(?:ok|strictEqual|equal))?\s*\(\s*true(?:\s*,\s*(?:true|['"][^'"]*['"]))?\s*\)\s*;?$/,
  ],
  python: [
    /^assert\s+(?:True(?:\s+is\s+True)?|1\s*==\s*1)(?:\s*,\s*['"][^'"]*['"])?$/,
    /^self\.assertTrue\s*\(\s*True\s*\)$/,
  ],
  go: [
    /^(?:assert|require)\.(?:True|Equal)\s*\(\s*[^,)]+\s*,\s*true(?:\s*,\s*true)?\s*\)\s*(?:;|\r?\n)\s*return\s+nil\s*;?$/,
  ],
  rust: [
    /^assert!\s*\(\s*true\s*\)\s*;?$/,
    /^assert_eq!\s*\(\s*(?:true\s*,\s*true|1\s*,\s*1)\s*\)\s*;?$/,
  ],
  csharp: [
    /^Assert\.(?:True|IsTrue)\s*\(\s*true(?:\s*,\s*"[^"]*")?\s*\)\s*;?$/,
    /^Assert\.(?:Equal|AreEqual)\s*\(\s*(?:true\s*,\s*true|1\s*,\s*1)\s*\)\s*;?$/,
    /^Assert\.That\s*\(\s*true\s*,\s*Is\.True\s*\)\s*;?$/,
    /^true\.Should\s*\(\s*\)\s*\.BeTrue\s*\(\s*\)\s*;?$/,
  ],
};

export function isTautologicalBody(strippedBody: string, language: StepVerifierLanguage): boolean {
  return TAUTOLOGICAL_BODY_BY_LANG[language].some((re) => re.test(strippedBody));
}

export function isPendingBody(rawBody: string, language: StepVerifierLanguage): boolean {
  if (PENDING_MARKER_BY_LANG[language].some((re) => re.test(rawBody))) {
    return true;
  }
  const stripped = stripCommentsForPendingCheck(rawBody, language);
  if (!stripped || isTautologicalBody(stripped, language)) return true;
  if (language === 'python') return stripped === 'pass' || stripped === '...' || /^return(?:\s+None)?$/.test(stripped);
  if (language === 'go') return /^(?:_\s*=\s*[^;\r\n]+[\r\n;\s]*)?return\s+nil\s*;?$/.test(stripped);
  if (language === 'rust') return /^(?:let\s+_\s*=\s*\(\s*\)\s*;?\s*)?(?:\(\s*\)|return(?:\s+\(\s*\))?\s*;?)?$/.test(stripped);
  return /^(?:return(?:\s+(?:undefined|void\s+0))?|void\s+0)\s*;?$/.test(stripped);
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

export function skipWhitespace(content: string, idx: number): number {
  let pos = idx;
  while (pos < content.length && /\s/.test(content[pos])) pos++;
  return pos;
}

export function extractArrowBodyAfterParams(content: string, pos: number): string | null {
  const searchStart = content[pos] === '(' ? extractBalancedBlock(content, pos, '(', ')').endIdx : pos;
  const arrowIdx = content.indexOf('=>', searchStart);
  if (arrowIdx === -1) return null;
  const bodyPos = skipWhitespace(content, arrowIdx + 2);
  if (content[bodyPos] === '{') {
    return extractBalancedBlock(content, bodyPos, '{', '}').body;
  }
  const end = content.indexOf('\n', bodyPos);
  return content.slice(bodyPos, end === -1 ? content.length : end).trim();
}

export function extractTsArrowOrFnBody(content: string, afterCommaIdx: number): string {
  let pos = skipWhitespace(content, afterCommaIdx);
  if (content.startsWith('async', pos) && /\s/.test(content[pos + 5] ?? '')) {
    pos = skipWhitespace(content, pos + 5);
  }
  if (!content.startsWith('function', pos)) {
    const arrowBody = extractArrowBodyAfterParams(content, pos);
    if (arrowBody !== null) return arrowBody;
  }
  const braceIdx = content.indexOf('{', pos);
  return braceIdx !== -1 ? extractBalancedBlock(content, braceIdx, '{', '}').body : '';
}

export function extractRegisterLoopCallbackPending(content: string): boolean {
  const registerIdx = content.search(/export\s+function\s+registerSteps\b/);
  if (registerIdx === -1) return true;
  const braceIdx = content.indexOf('{', registerIdx);
  if (braceIdx === -1) return true;
  const registerBody = extractBalancedBlock(content, braceIdx, '{', '}').body;
  const callMatch = /registry(?:\[[^\]]+\]|\.[A-Za-z0-9_]+)\s*\([^,)]+,/.exec(registerBody);
  if (!callMatch) return true;
  const cbBody = extractTsArrowOrFnBody(registerBody, callMatch.index + callMatch[0].length);
  return isPendingBody(cbBody, 'typescript');
}

export function parseTsStepSpecsFallback(content: string): ParsedStepDefinition[] {
  const defs: ParsedStepDefinition[] = [];
  const specsMatch = /const\s+STEP_SPECS[^=]*=\s*\[([\s\S]*?)\](?:\s*as\s+const)?\s*;/.exec(content);
  if (!specsMatch) return defs;
  const loopPending = extractRegisterLoopCallbackPending(content);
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

export function parseGoPatternExpr(expr: string): string | null {
  const litRe = /(`[^`]*`|"(?:\\.|[^"\\])*")/g;
  const parts: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = litRe.exec(expr)) !== null) {
    const tok = m[1];
    parts.push(tok.startsWith('`') ? tok.slice(1, -1) : tok.slice(1, -1).replace(/\\"/g, '"'));
  }
  return parts.length > 0 ? parts.join('') : null;
}

export function parseGoSteps(content: string): ParsedStepDefinition[] {
  const defs: ParsedStepDefinition[] = [];
  const stepRe = /ctx\.Step\s*\(\s*((?:`[^`]*`|"(?:\\.|[^"\\])*")(?:\s*\+\s*(?:`[^`]*`|"(?:\\.|[^"\\])*"))*)\s*,\s*func\s*\([^)]*\)[^{]*\{/g;
  let m: RegExpExecArray | null;
  while ((m = stepRe.exec(content)) !== null) {
    const pattern = parseGoPatternExpr(m[1]);
    if (!pattern) continue;
    const openBrace = m.index + m[0].length - 1;
    const { body } = extractBalancedBlock(content, openBrace, '{', '}');
    defs.push(buildStepDef(pattern, true, body, 'go'));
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
