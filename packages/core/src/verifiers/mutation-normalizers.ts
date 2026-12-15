/**
 * AI-SDLC: Polyglot Mutation Report Normalizers (AISDLC007)
 * Pure, zero-dependency, deterministic normalizers for all 6 supported mutation engines
 * with pre-read 50 MB / regular-file guard, O(n) XXE-free PITest XML parser, and
 * prototype-safe ReadonlyMap lookups (SEC-REQ-087-02).
 */

import * as fs from 'node:fs';
import {
  MUTATION_ENGINE_IDS,
  type MutationEngineId,
  type MutationPackageScore,
  type MutationReportSummary,
} from '../types/index.js';
import { isPlainJsonObject } from '../utils/fs.js';

export const MAX_MUTATION_REPORT_BYTES = 50 * 1024 * 1024;
const DETERMINISTIC_REPORT_TIMESTAMP = '1970-01-01T00:00:00.000Z';
const FORBIDDEN_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_ENGINE_SET: ReadonlySet<string> = new Set(MUTATION_ENGINE_IDS);
const BUILTIN_XML_ENTITIES: ReadonlySet<string> = new Set(['amp', 'lt', 'gt', 'quot', 'apos']);
const PARAMETER_ENTITY_RE = /%[A-Za-z_:][\w.-]*;/;

export interface MutantTally {
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  compileError: number;
  ignored: number;
}

export const ZERO_TALLY: Readonly<MutantTally> = {
  killed: 0,
  survived: 0,
  timeout: 0,
  noCoverage: 0,
  compileError: 0,
  ignored: 0,
};

type TallyTarget = keyof MutantTally | 'non_scored';

const STRYKER_STATUS_MAP: ReadonlyMap<string, TallyTarget> = new Map([
  ['Killed', 'killed'],
  ['Survived', 'survived'],
  ['Timeout', 'timeout'],
  ['NoCoverage', 'noCoverage'],
  ['CompileError', 'compileError'],
  ['Ignored', 'ignored'],
  ['RuntimeError', 'non_scored'],
  ['Pending', 'non_scored'],
]);

const PITEST_STATUS_MAP: ReadonlyMap<string, TallyTarget> = new Map([
  ['KILLED', 'killed'],
  ['SURVIVED', 'survived'],
  ['NO_COVERAGE', 'noCoverage'],
  ['TIMED_OUT', 'timeout'],
  ['NON_VIABLE', 'compileError'],
  ['MEMORY_ERROR', 'ignored'],
  ['RUN_ERROR', 'ignored'],
  ['NOT_STARTED', 'ignored'],
  ['STARTED', 'ignored'],
]);

const MUTMUT_STATUS_MAP: ReadonlyMap<string, TallyTarget> = new Map([
  ['killed', 'killed'],
  ['survived', 'survived'],
  ['suspicious', 'survived'],
  ['timeout', 'timeout'],
  ['timed_out', 'timeout'],
  ['no_tests', 'noCoverage'],
  ['nocoverage', 'noCoverage'],
  ['no_coverage', 'noCoverage'],
  ['compile_error', 'compileError'],
  ['typecheck_failed', 'compileError'],
  ['segfault', 'compileError'],
  ['skipped', 'ignored'],
  ['not_checked', 'ignored'],
]);

const CARGO_MUTANTS_STATUS_MAP: ReadonlyMap<string, TallyTarget> = new Map([
  ['CaughtMutant', 'killed'],
  ['MissedMutant', 'survived'],
  ['Timeout', 'timeout'],
  ['Unviable', 'compileError'],
  ['Skipped', 'ignored'],
]);

const GREMLINS_STATUS_MAP: ReadonlyMap<string, TallyTarget> = new Map([
  ['KILLED', 'killed'],
  ['LIVED', 'survived'],
  ['TIMED_OUT', 'timeout'],
  ['NOT_COVERED', 'noCoverage'],
  ['NOT_VIABLE', 'compileError'],
  ['SKIPPED', 'ignored'],
  ['RUNNABLE', 'ignored'],
]);

export function isValidMutationScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

export function assertValidMutationEngineId(engine: unknown): MutationEngineId {
  if (typeof engine === 'string' && VALID_ENGINE_SET.has(engine)) {
    return engine as MutationEngineId;
  }
  throw new Error(
    `AISDLC007: Unknown mutation engine "${String(engine)}". Supported engines: ${MUTATION_ENGINE_IDS.join(', ')}`
  );
}

export function assertNonNegativeSafeInt(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`AISDLC007: Invalid mutant count for ${label}: ${String(value)}`);
  }
  return value;
}

export function parseSafeJsonObject(rawJson: string, label: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(rawJson, (key, value: unknown) => {
    if (FORBIDDEN_JSON_KEYS.has(key)) {
      throw new Error(`AISDLC007: Forbidden key "${key}" detected in ${label}`);
    }
    return value;
  });
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`AISDLC007: ${label} must be a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

export function readConfinedMutationReport(reportPath: string, engine: MutationEngineId): string {
  assertValidMutationEngineId(engine);
  let stat: fs.Stats;
  try {
    stat = fs.statSync(reportPath);
  } catch (err) {
    throw new Error(`AISDLC007: ${engine} report unreadable at ${reportPath}: ${(err as Error).message}`);
  }
  if (!stat.isFile()) {
    throw new Error(`AISDLC007: ${engine} report path is not a regular file: ${reportPath}`);
  }
  if (stat.size > MAX_MUTATION_REPORT_BYTES) {
    throw new Error(
      `AISDLC007: ${engine} report exceeds ${MAX_MUTATION_REPORT_BYTES} byte limit (${stat.size} bytes): ${reportPath}`
    );
  }
  return fs.readFileSync(reportPath, 'utf-8');
}

export function buildPackageScores(byPackage: Map<string, MutantTally>): Record<string, MutationPackageScore> {
  const packages: Record<string, MutationPackageScore> = {};
  for (const [pkgName, tally] of byPackage.entries()) {
    if (FORBIDDEN_JSON_KEYS.has(pkgName)) continue;
    const scored = tally.killed + tally.timeout + tally.survived + tally.noCoverage;
    if (scored > 0) {
      packages[pkgName] = {
        score: ((tally.killed + tally.timeout) / scored) * 100,
        totalMutants: scored,
      };
    }
  }
  return packages;
}

function addTallyStatus(
  target: TallyTarget,
  totals: MutantTally,
  pkgTally?: MutantTally
): void {
  if (target === 'non_scored') return;
  totals[target] += 1;
  if (pkgTally) pkgTally[target] += 1;
}

function getOrCreatePkgTally(byPackage: Map<string, MutantTally>, pkg: string): MutantTally {
  const existing = byPackage.get(pkg);
  if (existing) return existing;
  const created: MutantTally = { ...ZERO_TALLY };
  byPackage.set(pkg, created);
  return created;
}

export function finalizeMutationSummary(
  totals: MutantTally,
  byPackage: Map<string, MutantTally>,
  engineLabel: string
): MutationReportSummary {
  for (const [k, v] of Object.entries(totals)) {
    assertNonNegativeSafeInt(v, `${engineLabel}.${k}`);
  }
  const scoredMutants = totals.killed + totals.timeout + totals.survived + totals.noCoverage;
  if (scoredMutants === 0) {
    throw new Error(`AISDLC007: ${engineLabel} report contains 0 scored mutants`);
  }
  const score = ((totals.killed + totals.timeout) / scoredMutants) * 100;
  if (!isValidMutationScore(score)) {
    throw new Error(`AISDLC007: ${engineLabel} produced invalid mutation score: ${String(score)}`);
  }
  return {
    ...totals,
    score,
    totalMutants: scoredMutants,
    packages: buildPackageScores(byPackage),
    updatedAt: DETERMINISTIC_REPORT_TIMESTAMP,
  };
}

function tallyStrykerFileMutants(
  fileEntry: unknown,
  totals: MutantTally,
  pkgTally: MutantTally,
  engineLabel: string
): void {
  if (!isPlainJsonObject(fileEntry) || !Array.isArray(fileEntry.mutants)) {
    throw new Error(`AISDLC007: Invalid ${engineLabel} file entry or missing mutants array`);
  }
  for (const mutant of fileEntry.mutants) {
    const status = (mutant as Record<string, unknown>)?.status;
    const target = typeof status === 'string' ? STRYKER_STATUS_MAP.get(status) : undefined;
    if (!target) {
      throw new Error(`AISDLC007: Unknown ${engineLabel} mutant status: ${String(status)}`);
    }
    addTallyStatus(target, totals, pkgTally);
  }
}

export function parseStrykerElementsReport(
  rawJson: string,
  engineLabel: 'stryker-js' | 'stryker-net' = 'stryker-js'
): MutationReportSummary {
  const parsed = parseSafeJsonObject(rawJson, `${engineLabel} mutation report`);
  if (!isPlainJsonObject(parsed.files)) {
    throw new Error(`AISDLC007: Missing "files" object in ${engineLabel} report`);
  }
  const totals: MutantTally = { ...ZERO_TALLY };
  const byPackage = new Map<string, MutantTally>();
  for (const [fp, entry] of Object.entries(parsed.files)) {
    const pkg = /^(packages\/[^/]+)\//.exec(fp.replace(/\\/g, '/'))?.[1] ?? 'root';
    tallyStrykerFileMutants(entry, totals, getOrCreatePkgTally(byPackage, pkg), engineLabel);
  }
  return finalizeMutationSummary(totals, byPackage, engineLabel);
}

function assertNoStrayCommentClose(chunk: string): string {
  if (chunk.includes('-->')) {
    throw new Error('AISDLC007: Stray XML comment terminator in PITest report');
  }
  return chunk;
}

function stripXmlCommentsLinear(rawXml: string): string {
  const parts: string[] = [];
  let pos = 0;
  while (pos < rawXml.length) {
    const start = rawXml.indexOf('<!--', pos);
    if (start === -1) {
      parts.push(assertNoStrayCommentClose(rawXml.slice(pos)));
      break;
    }
    parts.push(assertNoStrayCommentClose(rawXml.slice(pos, start)));
    const end = rawXml.indexOf('-->', start + 4);
    if (end === -1) throw new Error('AISDLC007: Unclosed XML comment in PITest report');
    pos = end + 3;
  }
  return parts.join('');
}

function validateXmlEntitiesLinear(xml: string): void {
  if (PARAMETER_ENTITY_RE.test(xml)) {
    throw new Error('AISDLC007: Disallowed parameter entity reference in PITest XML');
  }
  let pos = 0;
  while (pos < xml.length) {
    const amp = xml.indexOf('&', pos);
    if (amp === -1) break;
    const semi = xml.indexOf(';', amp + 1);
    const nextLt = xml.indexOf('<', amp + 1);
    if (semi === -1 || (nextLt !== -1 && nextLt < semi)) {
      throw new Error('AISDLC007: Unclosed XML entity reference in PITest XML');
    }
    const name = xml.slice(amp + 1, semi);
    if (!BUILTIN_XML_ENTITIES.has(name)) {
      throw new Error(`AISDLC007: Disallowed XML entity "&${name};" in PITest XML`);
    }
    pos = semi + 1;
  }
}

function findTagEndQuoteAware(xml: string, openIdx: number): number {
  let quote: '"' | "'" | null = null;
  for (let i = openIdx + 1; i < xml.length; i += 1) {
    const ch = xml[i];
    if (quote !== null) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  throw new Error('AISDLC007: Unclosed XML tag or attribute quote in PITest report');
}

function stripXmlProcessingInstruction(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('<?')) return trimmed;
  const piEnd = trimmed.indexOf('?>', 2);
  if (piEnd === -1) {
    throw new Error('AISDLC007: Unclosed XML processing instruction in PITest report');
  }
  return trimmed.slice(piEnd + 2).trim();
}

function extractPitestRootBody(cleaned: string): string {
  const trimmed = stripXmlProcessingInstruction(cleaned);
  if (!/^<mutations(?:\s|>)/.test(trimmed)) {
    throw new Error('AISDLC007: Missing or empty <mutations> root element in PITest XML');
  }
  const openEnd = findTagEndQuoteAware(trimmed, 0);
  if (trimmed[openEnd - 1] === '/') {
    throw new Error('AISDLC007: Empty self-closing <mutations/> root in PITest XML');
  }
  const closeTag = '</mutations>';
  const closeIdx = trimmed.indexOf(closeTag, openEnd + 1);
  if (closeIdx === -1 || closeIdx !== trimmed.length - closeTag.length) {
    throw new Error('AISDLC007: Malformed or multi-root <mutations> boundary in PITest XML');
  }
  return trimmed.slice(openEnd + 1, closeIdx);
}

function skipAttrWhitespace(str: string, idx: number): number {
  let i = idx;
  while (i < str.length && /\s/.test(str[i]!)) i += 1;
  return i;
}

function readNextXmlAttribute(
  tagBody: string,
  startIdx: number
): { name: string; value: string; nextIdx: number } | null {
  let i = skipAttrWhitespace(tagBody, startIdx);
  const nameStart = i;
  while (i < tagBody.length && /[A-Za-z0-9_:-]/.test(tagBody[i]!)) i += 1;
  const name = tagBody.slice(nameStart, i);
  i = skipAttrWhitespace(tagBody, i);
  if (tagBody[i] !== '=') {
    return i < tagBody.length ? { name: '', value: '', nextIdx: i + 1 } : null;
  }
  i = skipAttrWhitespace(tagBody, i + 1);
  const quote = tagBody[i];
  if (quote !== '"' && quote !== "'") return null;
  const valStart = i + 1;
  const valEnd = tagBody.indexOf(quote, valStart);
  if (valEnd === -1) return null;
  return { name, value: tagBody.slice(valStart, valEnd), nextIdx: valEnd + 1 };
}

function extractXmlAttribute(tagBody: string, attrName: string): string | undefined {
  let i = 0;
  while (i < tagBody.length) {
    const parsed = readNextXmlAttribute(tagBody, i);
    if (!parsed) break;
    if (parsed.name === attrName) return parsed.value;
    i = parsed.nextIdx;
  }
  return undefined;
}

function extractInnerXmlTag(inner: string, tagName: string): string | undefined {
  const open = `<${tagName}>`;
  const close = `</${tagName}>`;
  const start = inner.indexOf(open);
  if (start === -1) return undefined;
  const end = inner.indexOf(close, start + open.length);
  return end === -1 ? undefined : inner.slice(start + open.length, end).trim();
}

function derivePitestPackage(inner: string): string {
  const cls = extractInnerXmlTag(inner, 'mutatedClass');
  if (cls) {
    const lastDot = cls.lastIndexOf('.');
    return lastDot > 0 ? cls.slice(0, lastDot) : cls;
  }
  return extractInnerXmlTag(inner, 'sourceFile') || 'root';
}

function assertValidPitestTagBoundary(ch: string | undefined): void {
  if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r' && ch !== '>' && ch !== '/') {
    throw new Error('AISDLC007: Unexpected element inside <mutations> in PITest XML');
  }
}

function parseSinglePitestElement(
  body: string,
  nextOpen: number
): { target: TallyTarget; pkg: string; nextPos: number } {
  assertValidPitestTagBoundary(body[nextOpen + 9]);
  const tagEnd = findTagEndQuoteAware(body, nextOpen);
  const selfClosing = body[tagEnd - 1] === '/';
  const tagAttrs = body.slice(nextOpen + 9, selfClosing ? tagEnd - 1 : tagEnd);
  const status = extractXmlAttribute(tagAttrs, 'status');
  const target = status ? PITEST_STATUS_MAP.get(status) : undefined;
  if (!target) {
    throw new Error(`AISDLC007: Missing or unknown PITest mutation status: ${String(status)}`);
  }
  if (selfClosing) return { target, pkg: 'root', nextPos: tagEnd + 1 };
  const closeIdx = body.indexOf('</mutation>', tagEnd + 1);
  if (closeIdx === -1) throw new Error('AISDLC007: Unclosed <mutation> element in PITest XML');
  const pkg = derivePitestPackage(body.slice(tagEnd + 1, closeIdx));
  return { target, pkg, nextPos: closeIdx + '</mutation>'.length };
}

function scanPitestMutationElements(body: string, totals: MutantTally, byPackage: Map<string, MutantTally>): void {
  let pos = 0;
  while (pos < body.length) {
    const nextOpen = body.indexOf('<mutation', pos);
    const strayClose = body.indexOf('</mutation>', pos);
    if (strayClose !== -1 && (nextOpen === -1 || strayClose < nextOpen)) {
      throw new Error('AISDLC007: Unmatched </mutation> tag in PITest XML');
    }
    if (nextOpen === -1) break;
    const parsed = parseSinglePitestElement(body, nextOpen);
    addTallyStatus(parsed.target, totals, getOrCreatePkgTally(byPackage, parsed.pkg));
    pos = parsed.nextPos;
  }
}

export function parsePitestXmlReport(rawXml: string): MutationReportSummary {
  if (typeof rawXml !== 'string' || Buffer.byteLength(rawXml, 'utf-8') > MAX_MUTATION_REPORT_BYTES) {
    throw new Error('AISDLC007: PITest XML report is invalid or exceeds 50 MB limit');
  }
  const withoutBom = rawXml.startsWith('\uFEFF') ? rawXml.slice(1) : rawXml;
  const cleaned = stripXmlCommentsLinear(withoutBom);
  if (cleaned.includes('<!')) {
    throw new Error('AISDLC007: Disallowed XML construct (DOCTYPE/ENTITY/CDATA) in PITest report');
  }
  validateXmlEntitiesLinear(cleaned);
  const body = extractPitestRootBody(cleaned);
  const totals: MutantTally = { ...ZERO_TALLY };
  const byPackage = new Map<string, MutantTally>();
  scanPitestMutationElements(body, totals, byPackage);
  return finalizeMutationSummary(totals, byPackage, 'pitest');
}

function normalizeMutmutStatus(raw: string): TallyTarget | undefined {
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return MUTMUT_STATUS_MAP.get(key);
}

const MUTMUT_FLAT_KEY_MAP: ReadonlyMap<string, keyof MutantTally> = new Map([
  ['killed', 'killed'],
  ['survived', 'survived'],
  ['suspicious', 'survived'],
  ['timeout', 'timeout'],
  ['timed_out', 'timeout'],
  ['no_tests', 'noCoverage'],
  ['nocoverage', 'noCoverage'],
  ['no_coverage', 'noCoverage'],
  ['compile_error', 'compileError'],
  ['skipped', 'ignored'],
  ['not_checked', 'ignored'],
]);

function parseMutmutFlatJson(parsed: Record<string, unknown>): MutationReportSummary | null {
  let matched = false;
  const totals: MutantTally = { ...ZERO_TALLY };
  for (const [key, field] of MUTMUT_FLAT_KEY_MAP.entries()) {
    if (parsed[key] !== undefined) {
      totals[field] += assertNonNegativeSafeInt(parsed[key], `mutmut.${key}`);
      matched = true;
    }
  }
  return matched ? finalizeMutationSummary(totals, new Map(), 'mutmut') : null;
}

function tallyMutmutMutantsArray(mutants: unknown[]): MutationReportSummary {
  const totals: MutantTally = { ...ZERO_TALLY };
  for (const item of mutants) {
    const status = isPlainJsonObject(item) && typeof item.status === 'string' ? item.status : '';
    const target = normalizeMutmutStatus(status);
    if (!target) throw new Error(`AISDLC007: Unknown mutmut status: ${String(status)}`);
    addTallyStatus(target, totals);
  }
  return finalizeMutationSummary(totals, new Map(), 'mutmut');
}

function tallyMutmutResultsMap(results: Record<string, unknown>): MutationReportSummary {
  const totals: MutantTally = { ...ZERO_TALLY };
  for (const val of Object.values(results)) {
    const target = typeof val === 'string' ? normalizeMutmutStatus(val) : undefined;
    if (!target) throw new Error(`AISDLC007: Unknown mutmut result status: ${String(val)}`);
    addTallyStatus(target, totals);
  }
  return finalizeMutationSummary(totals, new Map(), 'mutmut');
}

function parseMutmutJson(rawJson: string): MutationReportSummary {
  const parsed = parseSafeJsonObject(rawJson, 'mutmut report');
  const flat = parseMutmutFlatJson(parsed);
  if (flat) return flat;
  if (Array.isArray(parsed.mutants)) return tallyMutmutMutantsArray(parsed.mutants);
  if (isPlainJsonObject(parsed.results)) return tallyMutmutResultsMap(parsed.results);
  throw new Error('AISDLC007: Unrecognized mutmut JSON report schema');
}

const MUTMUT_HEADER_RE = /^(Survived|Killed|Timed out|Suspicious|Skipped|Not checked|No tests|Compile error|Typecheck failed|Segfault)\s*\((\d+)\)\s*:?\s*$/i;
const MUTMUT_KV_RE = /^(killed|survived|timed?_out|timeout|suspicious|skipped|not_checked|no_tests|compile_error)\s*[:=]\s*(\d+)\s*$/i;
const MUTMUT_V3_LINE_RE = /^([A-Za-z0-9_.\-:/]+)\s*:\s*([A-Za-z_ -]+)$/;

function applyMutmutCountMatch(rawStatus: string, rawCount: string, totals: MutantTally): boolean {
  const target = normalizeMutmutStatus(rawStatus);
  if (!target || target === 'non_scored') return false;
  totals[target] += assertNonNegativeSafeInt(Number(rawCount), `mutmut.${rawStatus}`);
  return true;
}

function applyMutmutCliLine(line: string, totals: MutantTally): boolean {
  const countMatch = MUTMUT_HEADER_RE.exec(line) ?? MUTMUT_KV_RE.exec(line);
  if (countMatch) return applyMutmutCountMatch(countMatch[1]!, countMatch[2]!, totals);
  const v3 = MUTMUT_V3_LINE_RE.exec(line);
  const target = v3 ? normalizeMutmutStatus(v3[2]!) : undefined;
  if (!target) return false;
  addTallyStatus(target, totals);
  return true;
}

function parseMutmutCliText(rawText: string): MutationReportSummary {
  const totals: MutantTally = { ...ZERO_TALLY };
  let parsedAny = false;
  for (const rawLine of rawText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line && applyMutmutCliLine(line, totals)) parsedAny = true;
  }
  if (!parsedAny) throw new Error('AISDLC007: Unrecognized mutmut CLI text report');
  return finalizeMutationSummary(totals, new Map(), 'mutmut');
}

export function parseMutmutReport(rawContent: string): MutationReportSummary {
  if (typeof rawContent !== 'string' || Buffer.byteLength(rawContent, 'utf-8') > MAX_MUTATION_REPORT_BYTES) {
    throw new Error('AISDLC007: mutmut report is invalid or exceeds 50 MB limit');
  }
  const trimmed = rawContent.trimStart();
  return trimmed.startsWith('{') ? parseMutmutJson(rawContent) : parseMutmutCliText(rawContent);
}

function resolveCargoMutantOutcome(item: Record<string, unknown> & { summary: string }): { target: TallyTarget; pkg: string } {
  if (!isPlainJsonObject(item.scenario)) {
    throw new Error('AISDLC007: Invalid cargo-mutants scenario object');
  }
  if (item.summary === 'Success') {
    throw new Error('AISDLC007: Invalid cargo-mutants summary "Success" on Mutant scenario');
  }
  const target = CARGO_MUTANTS_STATUS_MAP.get(item.summary);
  if (!target) {
    throw new Error(`AISDLC007: Unknown cargo-mutants outcome summary: ${item.summary}`);
  }
  const mutant = isPlainJsonObject(item.scenario.Mutant) ? item.scenario.Mutant : undefined;
  const pkg = typeof mutant?.package === 'string' && mutant.package ? mutant.package : 'root';
  return { target, pkg };
}

function processCargoOutcome(
  item: unknown,
  totals: MutantTally,
  byPackage: Map<string, MutantTally>
): void {
  if (!isPlainJsonObject(item) || typeof item.summary !== 'string') {
    throw new Error('AISDLC007: Invalid cargo-mutants outcome entry');
  }
  if (item.scenario === 'Baseline') {
    if (item.summary !== 'Success') {
      throw new Error(`AISDLC007: cargo-mutants Baseline scenario failed: ${item.summary}`);
    }
    return;
  }
  const { target, pkg } = resolveCargoMutantOutcome(item as Record<string, unknown> & { summary: string });
  addTallyStatus(target, totals, getOrCreatePkgTally(byPackage, pkg));
}

export function parseCargoMutantsReport(rawJson: string): MutationReportSummary {
  const parsed = parseSafeJsonObject(rawJson, 'cargo-mutants outcomes.json');
  if (!Array.isArray(parsed.outcomes)) {
    throw new Error('AISDLC007: Missing "outcomes" array in cargo-mutants report');
  }
  const totals: MutantTally = { ...ZERO_TALLY };
  const byPackage = new Map<string, MutantTally>();
  for (const item of parsed.outcomes) {
    processCargoOutcome(item, totals, byPackage);
  }
  return finalizeMutationSummary(totals, byPackage, 'cargo-mutants');
}

const GREMLINS_TOP_LEVEL_MAP: ReadonlyMap<string, keyof MutantTally> = new Map([
  ['mutants_killed', 'killed'],
  ['killed', 'killed'],
  ['mutants_lived', 'survived'],
  ['lived', 'survived'],
  ['mutants_timed_out', 'timeout'],
  ['timed_out', 'timeout'],
  ['mutants_not_covered', 'noCoverage'],
  ['not_covered', 'noCoverage'],
  ['mutants_not_viable', 'compileError'],
  ['not_viable', 'compileError'],
  ['mutants_skipped', 'ignored'],
  ['skipped', 'ignored'],
]);

function parseGremlinsFiles(files: unknown[]): MutationReportSummary {
  const totals: MutantTally = { ...ZERO_TALLY };
  const byPackage = new Map<string, MutantTally>();
  for (const fileEntry of files) {
    if (!isPlainJsonObject(fileEntry) || !Array.isArray(fileEntry.mutations)) {
      throw new Error('AISDLC007: Invalid gremlins file entry or missing mutations array');
    }
    const pkg = typeof fileEntry.file_name === 'string' && fileEntry.file_name ? fileEntry.file_name : 'root';
    const pkgTally = getOrCreatePkgTally(byPackage, pkg);
    for (const m of fileEntry.mutations) {
      const rawStatus = isPlainJsonObject(m) && typeof m.status === 'string' ? m.status : '';
      const norm = rawStatus.trim().toUpperCase().replace(/[\s-]+/g, '_');
      const target = GREMLINS_STATUS_MAP.get(norm);
      if (!target) {
        throw new Error(`AISDLC007: Unknown gremlins mutant status: ${String(rawStatus)}`);
      }
      addTallyStatus(target, totals, pkgTally);
    }
  }
  return finalizeMutationSummary(totals, byPackage, 'gremlins');
}

export function parseGremlinsReport(rawJson: string): MutationReportSummary {
  const parsed = parseSafeJsonObject(rawJson, 'gremlins report');
  if (Array.isArray(parsed.files)) {
    return parseGremlinsFiles(parsed.files);
  }
  const totals: MutantTally = { ...ZERO_TALLY };
  let matched = false;
  for (const [key, field] of GREMLINS_TOP_LEVEL_MAP.entries()) {
    if (parsed[key] !== undefined) {
      totals[field] += assertNonNegativeSafeInt(parsed[key], `gremlins.${key}`);
      matched = true;
    }
  }
  if (!matched) {
    throw new Error('AISDLC007: Unrecognized gremlins JSON report schema');
  }
  return finalizeMutationSummary(totals, new Map(), 'gremlins');
}

export function normalizeMutationReport(engine: MutationEngineId, rawContent: string): MutationReportSummary {
  const validEngine = assertValidMutationEngineId(engine);
  if (typeof rawContent !== 'string' || Buffer.byteLength(rawContent, 'utf-8') > MAX_MUTATION_REPORT_BYTES) {
    throw new Error(`AISDLC007: ${validEngine} report exceeds ${MAX_MUTATION_REPORT_BYTES} byte limit`);
  }
  switch (validEngine) {
    case 'stryker-js':
    case 'stryker-net':
      return parseStrykerElementsReport(rawContent, validEngine);
    case 'pitest':
      return parsePitestXmlReport(rawContent);
    case 'mutmut':
      return parseMutmutReport(rawContent);
    case 'cargo-mutants':
      return parseCargoMutantsReport(rawContent);
    case 'gremlins':
      return parseGremlinsReport(rawContent);
  }
}
