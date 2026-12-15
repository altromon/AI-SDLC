/**
 * AI-SDLC: Deterministic Structured Behaviour (SB-*) & Lifecycle (LC-*) Gherkin Compiler
 * Cites: FR-084-01-SB-LC-GHERKIN-COMPILER, SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING, PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION, TSK-084-01
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { extractLevel2Headings, stripCodeFencesAndHtmlComments } from '../pdac/bilingual-sections.js';
import { canonicalSort } from '../utils/fs.js';

export type CompiledFeatureLanguage = 'en' | 'es';

export interface SneakPathPair {
  state: string;
  trigger: string;
}

export interface CompiledFeatureOutput {
  id: string;
  sourceKind: 'structured-behaviour' | 'domain-lifecycle';
  language: CompiledFeatureLanguage;
  content: string;
  scenarioCount: number;
}

export interface StructuredBehaviourInput {
  id: string;
  title: string;
  language?: CompiledFeatureLanguage;
  body?: string;
  illustrates?: string[];
  given?: string[];
  when: string;
  then: string[];
  sourceRelPath?: string;
}

export interface LifecycleStateInput {
  id: string;
  terminal?: boolean;
}

export interface LifecycleTransitionInput {
  from: string[];
  trigger: string;
  to: string;
}

export interface LifecycleSneakPathInput {
  id: string;
  title: string;
  status: string;
  language?: CompiledFeatureLanguage;
  body?: string;
  states: LifecycleStateInput[];
  transitions: LifecycleTransitionInput[];
  sourceRelPath?: string;
}

const VALID_GHERKIN_TAG_RE = /^@[A-Za-z0-9_-]+$/;
const ES_HEADINGS: ReadonlySet<string> = new Set([
  'Intención',
  'Límites',
  'Propósito',
  'Invariantes',
  'Semántica de Estados',
  'Semántica de Transiciones',
]);

/** Strips line breaks, Unicode line separators, and ASCII control characters from a Gherkin line. */
export function sanitizeGherkinLine(value: string): string {
  return String(value)
    .replace(/[\r\n\u2028\u2029\u0085]+/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Escapes backslashes, pipes, and line separators for Gherkin Examples table cells. */
export function escapeGherkinTableCell(value: string): string {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/[\r\n\u2028\u2029\u0085]+/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
}

export function checkNoSymlinkSegments(resolvedRoot: string, relPath: string): void {
  const segments = relPath.split(/[\\/]/).filter(Boolean);
  let current = resolvedRoot;
  for (const seg of segments) {
    current = path.join(current, seg);
    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(current);
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return;
      throw err;
    }
    if (stat.isSymbolicLink()) {
      throw new Error(`ERR_SYMLINK_FORBIDDEN: symlink segment detected at '${seg}'`);
    }
  }
}

/** Validates that `candidatePath` stays confined inside `rootDir` without symlinks or `.git` segments. */
export function assertConfinedOutputPath(rootDir: string, candidatePath: string): string {
  if (!candidatePath || candidatePath.includes('\0')) {
    throw new Error('ERR_PATH_TRAVERSAL_DETECTED: empty or null-byte output path');
  }
  const resolvedRoot = path.resolve(rootDir);
  const resolvedCandidate = path.resolve(resolvedRoot, candidatePath);
  const rel = path.relative(resolvedRoot, resolvedCandidate);
  const parts = rel.split(/[\\/]/).filter(Boolean);

  if (!rel || rel === '.' || parts[0] === '..' || path.isAbsolute(rel) || parts.some((p) => p.toLowerCase() === '.git')) {
    throw new Error(`ERR_PATH_TRAVERSAL_DETECTED: '${candidatePath}' escapes confined rootDir`);
  }
  checkNoSymlinkSegments(resolvedRoot, rel);
  return resolvedCandidate;
}

export function normalizeTag(raw: string): string {
  const trimmed = sanitizeGherkinLine(raw);
  const withAt = trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
  if (!VALID_GHERKIN_TAG_RE.test(withAt)) {
    throw new Error(`ERR_INVALID_GHERKIN_TAG: invalid tag '${raw}'`);
  }
  return withAt;
}

function detectLanguage(body?: string, explicit?: CompiledFeatureLanguage): CompiledFeatureLanguage {
  if (explicit === 'en' || explicit === 'es') return explicit;
  const stripped = stripCodeFencesAndHtmlComments(body ?? '');
  const headings = extractLevel2Headings(stripped);
  return headings.some((h) => ES_HEADINGS.has(h)) ? 'es' : 'en';
}

export function buildHeaderLines(language: CompiledFeatureLanguage, sourceRelPath?: string): string[] {
  const lines = [`# language: ${language}`];
  if (sourceRelPath) {
    lines.push(`# Source: ${sanitizeGherkinLine(sourceRelPath.replace(/\\/g, '/'))}`);
  }
  return lines;
}

export function formatSbSteps(
  language: CompiledFeatureLanguage,
  given: string[],
  when: string,
  then: string[]
): string[] {
  const kw =
    language === 'es'
      ? { given: 'Dado', when: 'Cuando', then: 'Entonces', and: 'Y' }
      : { given: 'Given', when: 'When', then: 'Then', and: 'And' };
  const lines: string[] = [];
  given.forEach((g, idx) => lines.push(`    ${idx === 0 ? kw.given : kw.and} ${g}`));
  lines.push(`    ${kw.when} ${when}`);
  then.forEach((t, idx) => lines.push(`    ${idx === 0 ? kw.then : kw.and} ${t}`));
  return lines;
}

/** Compiles a `structured-behaviour` (`SB-*`) specification into a deterministic LF `.feature` document. */
export function compileStructuredBehaviourFeature(input: StructuredBehaviourInput): CompiledFeatureOutput {
  const idTag = normalizeTag(input.id);
  const illustratesTags = (input.illustrates ?? []).map(normalizeTag);
  const givenItems = (input.given ?? []).map(sanitizeGherkinLine).filter(Boolean);
  const whenLine = sanitizeGherkinLine(input.when);
  const thenItems = (input.then ?? []).map(sanitizeGherkinLine).filter(Boolean);

  if (!whenLine || thenItems.length === 0) {
    throw new Error(`ERR_INVALID_SB_SPEC: '${input.id}' requires non-empty 'when' and 'then' clauses`);
  }

  const language = detectLanguage(input.body, input.language);
  const featureKw = language === 'es' ? 'Característica' : 'Feature';
  const scenarioKw = language === 'es' ? 'Escenario' : 'Scenario';
  const title = sanitizeGherkinLine(input.title || input.id);
  const tags = [idTag, '@automated', '@regression', ...illustratesTags].join(' ');

  const lines = [
    ...buildHeaderLines(language, input.sourceRelPath),
    tags,
    `${featureKw}: ${title}`,
    `  ${scenarioKw}: ${title}`,
    ...formatSbSteps(language, givenItems, whenLine, thenItems),
  ];

  return {
    id: input.id,
    sourceKind: 'structured-behaviour',
    language,
    content: `${lines.join('\n')}\n`,
    scenarioCount: 1,
  };
}

/** Computes `(nonTerminalStates x distinctTriggers) \ declaredTransitions` sorted by Unicode code point. */
export function computeLifecycleSneakPaths(input: {
  states: LifecycleStateInput[];
  transitions: LifecycleTransitionInput[];
}): SneakPathPair[] {
  const nonTerminal = Array.from(
    new Set(input.states.filter((s) => s.terminal !== true).map((s) => s.id))
  ).sort(canonicalSort);
  const triggers = Array.from(new Set(input.transitions.map((t) => t.trigger))).sort(canonicalSort);
  const declared = new Set<string>();

  for (const tr of input.transitions) {
    for (const fromState of tr.from) {
      declared.add(`${fromState}\u0000${tr.trigger}`);
    }
  }

  const sneakPaths: SneakPathPair[] = [];
  for (const state of nonTerminal) {
    for (const trigger of triggers) {
      if (!declared.has(`${state}\u0000${trigger}`)) {
        sneakPaths.push({ state, trigger });
      }
    }
  }
  return sneakPaths;
}

export function buildLifecycleOutlineLines(language: CompiledFeatureLanguage, title: string, sneakPaths: SneakPathPair[]): string[] {
  const isEs = language === 'es';
  const header = [
    `${isEs ? 'Característica' : 'Feature'}: ${title}`,
    `  ${isEs ? 'Esquema del escenario' : 'Scenario Outline'}: ${isEs ? 'Transiciones no permitidas (sneak paths)' : 'Disallowed sneak-path transitions'}`,
    isEs ? '    Dado que el ciclo de vida está en estado "<state>"' : '    Given the lifecycle is in state "<state>"',
    isEs ? '    Cuando se aplica el disparador "<trigger>"' : '    When trigger "<trigger>" is applied',
    isEs ? '    Entonces la transición es rechazada' : '    Then the transition is rejected',
    '',
    `    ${isEs ? 'Ejemplos' : 'Examples'}:`,
    '      | state | trigger |',
  ];
  const rows = sneakPaths.map(
    (pair) => `      | ${escapeGherkinTableCell(pair.state)} | ${escapeGherkinTableCell(pair.trigger)} |`
  );
  return [...header, ...rows];
}

/** Compiles an active `domain-lifecycle` (`LC-*`) into a `@invalid @sneak-path` `Scenario Outline`, or `null` if draft/complete. */
export function compileLifecycleSneakPathFeature(input: LifecycleSneakPathInput): CompiledFeatureOutput | null {
  if (input.status !== 'active') return null;
  const sneakPaths = computeLifecycleSneakPaths({ states: input.states, transitions: input.transitions });
  if (sneakPaths.length === 0) return null;

  const idTag = normalizeTag(input.id);
  const language = detectLanguage(input.body, input.language);
  const title = sanitizeGherkinLine(input.title || input.id);
  const lines = [
    ...buildHeaderLines(language, input.sourceRelPath),
    `${idTag} @invalid @sneak-path`,
    ...buildLifecycleOutlineLines(language, title, sneakPaths),
  ];

  return {
    id: input.id,
    sourceKind: 'domain-lifecycle',
    language,
    content: `${lines.join('\n')}\n`,
    scenarioCount: 1,
  };
}
