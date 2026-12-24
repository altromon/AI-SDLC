/**
 * AI-SDLC: Universal Multi-Format Code Coverage Normalizer
 * Ingests and normalizes Istanbul JSON, LCOV, Cobertura XML (.NET Coverlet / Pytest-cov),
 * JaCoCo XML (Java/Kotlin), Go coverprofile, and LLVM-cov JSON (Rust/C/C++).
 */

import * as fs from 'fs';
import * as path from 'path';
import { CodeCoverageSummary } from '../types/index.js';
import { canonicalSort, isSafeWithinRoot, safeRealpath } from '../utils/fs.js';

export const MAX_GO_COVER_SPAN = 50_000;
export const MAX_TOTAL_GO_COVER_LINES = 500_000;
export const MAX_WALK_DEPTH = 20;
const DEFAULT_COVERAGE_EXCLUDES: readonly string[] = [
  'node_modules',
  '.git',
  'bin',
  'obj',
  'dist',
  'target',
  '.pytest_cache',
  '__pycache__',
];

export const SUPPORTED_COVERAGE_FORMATS_HINT =
  'coverage-summary.json, lcov.info, coverage.cobertura.xml / coverage.xml, jacoco.xml, coverage.out, or llvm-cov.json';

export function roundPct(value: number): number {
  return Math.round(value * 10) / 10;
}

export function ratioPct(hit: number, total: number, emptyFallback = 100): number {
  return total > 0 ? roundPct((hit / total) * 100) : emptyFallback;
}

export function isVitestMidFlight(rel: string, fullPath: string, excludeVitestMidFlight: boolean): boolean {
  if (!excludeVitestMidFlight || !process.env.VITEST || rel !== 'coverage/coverage-summary.json') {
    return false;
  }
  return path.resolve(fullPath) === path.resolve(process.cwd(), rel);
}

export function parseIstanbulCoverageSummary(filePath: string, relSource: string): CodeCoverageSummary | null {
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, unknown>;
    const total = raw.total as Record<string, Record<string, unknown>> | undefined;
    if (!total || typeof total !== 'object') return null;
    const linesPct = Number(total.lines?.pct);
    const branchesPct = Number(total.branches?.pct);
    const functionsPct = Number(total.functions?.pct);
    if ([linesPct, branchesPct, functionsPct].some(Number.isNaN)) return null;
    const statementsPct = total.statements?.pct !== undefined ? Number(total.statements.pct) : undefined;
    return { linesPct, branchesPct, functionsPct, statementsPct, source: relSource, format: 'istanbul' };
  } catch {
    return null;
  }
}

export function updateLcovCounts(line: string, counts: Record<string, number>): void {
  const idx = line.indexOf(':');
  if (idx === -1) return;
  const key = line.slice(0, idx);
  if (Object.prototype.hasOwnProperty.call(counts, key)) {
    counts[key] += parseInt(line.slice(idx + 1), 10) || 0;
  }
}

export function parseLcovCoverage(filePath: string, relSource: string): CodeCoverageSummary | null {
  try {
    const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);
    const counts: Record<string, number> = { LF: 0, LH: 0, BRF: 0, BRH: 0, FNF: 0, FNH: 0 };
    for (const line of lines) updateLcovCounts(line, counts);
    if (counts.LF === 0 && counts.FNF === 0 && counts.BRF === 0) return null;
    return {
      linesPct: ratioPct(counts.LH, counts.LF),
      branchesPct: ratioPct(counts.BRH, counts.BRF),
      functionsPct: ratioPct(counts.FNH, counts.FNF),
      source: relSource,
      format: 'lcov',
    };
  } catch {
    return null;
  }
}

export function readXmlAttr(tag: string, attrName: string): number | undefined {
  const escaped = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*["']([^"']+)["']`);
  const match = tag.match(re);
  if (!match) return undefined;
  const raw = match[1].trim();
  if (!raw) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function resolveCoberturaRatePct(
  tag: string,
  rateAttr: string,
  coveredAttr: string,
  validAttr: string,
  fallbackPct = 100
): number | undefined {
  const covered = readXmlAttr(tag, coveredAttr);
  const valid = readXmlAttr(tag, validAttr);
  if (covered !== undefined && valid !== undefined) {
    return valid > 0 ? ratioPct(covered, valid) : fallbackPct;
  }
  const rate = readXmlAttr(tag, rateAttr);
  return rate !== undefined ? roundPct(rate * 100) : undefined;
}

export function computeCoberturaMethodPct(xml: string, fallbackPct: number): number {
  const methodTags = xml.match(/<method\b[^>]*>/g);
  if (!methodTags || methodTags.length === 0) return fallbackPct;
  let covered = 0;
  for (const tag of methodTags) {
    const lineRate = readXmlAttr(tag, 'line-rate');
    if (lineRate !== undefined && lineRate > 0) covered++;
  }
  return ratioPct(covered, methodTags.length);
}

export function parseCoberturaXmlCoverage(filePath: string, relSource: string): CodeCoverageSummary | null {
  try {
    const xml = fs.readFileSync(filePath, 'utf-8');
    const rootMatch = xml.match(/<coverage\b[^>]*>/);
    if (!rootMatch) return null;
    const rootTag = rootMatch[0];
    const linesPct = resolveCoberturaRatePct(rootTag, 'line-rate', 'lines-covered', 'lines-valid');
    if (linesPct === undefined) return null;
    const branchesPct = resolveCoberturaRatePct(rootTag, 'branch-rate', 'branches-covered', 'branches-valid') ?? 100;
    const functionsPct = computeCoberturaMethodPct(xml, linesPct);
    return { linesPct, branchesPct, functionsPct, source: relSource, format: 'cobertura' };
  } catch {
    return null;
  }
}

export function extractReportLevelJacocoCounters(xml: string): Map<string, { covered: number; missed: number }> {
  const counters = new Map<string, { covered: number; missed: number }>();
  const lastPkgClose = xml.lastIndexOf('</package>');
  const tail = lastPkgClose !== -1 ? xml.slice(lastPkgClose) : xml;
  const counterRe = /<counter\b([^>]*)\/?>/g;
  let match: RegExpExecArray | null;
  while ((match = counterRe.exec(tail)) !== null) {
    const attrs = match[1];
    const typeMatch = attrs.match(/(?:^|\s)type\s*=\s*["']([^"']+)["']/);
    const missed = readXmlAttr(attrs, 'missed') ?? 0;
    const covered = readXmlAttr(attrs, 'covered') ?? 0;
    if (typeMatch) counters.set(typeMatch[1], { covered, missed });
  }
  return counters;
}

export function jacocoCounterPct(
  counters: Map<string, { covered: number; missed: number }>,
  key: string,
  fallback = 100
): number | undefined {
  const entry = counters.get(key);
  if (!entry) return undefined;
  return ratioPct(entry.covered, entry.covered + entry.missed, fallback);
}

export function parseJacocoXmlCoverage(filePath: string, relSource: string): CodeCoverageSummary | null {
  try {
    const xml = fs.readFileSync(filePath, 'utf-8');
    if (!/<report\b/.test(xml)) return null;
    const counters = extractReportLevelJacocoCounters(xml);
    const linesPct = jacocoCounterPct(counters, 'LINE') ?? jacocoCounterPct(counters, 'INSTRUCTION');
    if (linesPct === undefined) return null;
    const branchesPct = jacocoCounterPct(counters, 'BRANCH') ?? 100;
    const functionsPct = jacocoCounterPct(counters, 'METHOD') ?? 100;
    return { linesPct, branchesPct, functionsPct, source: relSource, format: 'jacoco' };
  } catch {
    return null;
  }
}

export function parseGoCoverLine(raw: string): { stmts: number; covered: number } | null {
  const line = raw.trim();
  if (!line || line.startsWith('mode:')) return null;
  const parts = line.split(/\s+/);
  if (parts.length < 3) return null;
  if (!/^\d+$/.test(parts[1]) || !/^\d+$/.test(parts[2])) return null;
  const stmts = Number(parts[1]);
  const count = Number(parts[2]);
  return { stmts, covered: count > 0 ? stmts : 0 };
}

export function parseGoCoverProfile(filePath: string, relSource: string): CodeCoverageSummary | null {
  try {
    const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);
    if (!lines.some((l) => l.startsWith('mode:'))) return null;
    let totalStmts = 0;
    let coveredStmts = 0;
    for (const raw of lines) {
      const parsed = parseGoCoverLine(raw);
      if (!parsed) continue;
      totalStmts += parsed.stmts;
      coveredStmts += parsed.covered;
    }
    if (totalStmts === 0) return null;
    const pct = ratioPct(coveredStmts, totalStmts);
    return { linesPct: pct, branchesPct: pct, functionsPct: pct, statementsPct: pct, source: relSource, format: 'go-coverprofile' };
  } catch {
    return null;
  }
}

export interface LlvmAccumulator {
  linesHit: number;
  linesTotal: number;
  branchesHit: number;
  branchesTotal: number;
  funcsHit: number;
  funcsTotal: number;
}

export function addLlvmMetricTotals(acc: LlvmAccumulator, totals: Record<string, Record<string, unknown>>): void {
  acc.linesTotal += Number(totals.lines?.count) || 0;
  acc.linesHit += Number(totals.lines?.covered) || 0;
  acc.branchesTotal += Number(totals.branches?.count) || 0;
  acc.branchesHit += Number(totals.branches?.covered) || 0;
  acc.funcsTotal += Number(totals.functions?.count) || 0;
  acc.funcsHit += Number(totals.functions?.covered) || 0;
}

export function accumulateLlvmTotals(data: Array<Record<string, unknown>>): LlvmAccumulator | null {
  const acc: LlvmAccumulator = { linesHit: 0, linesTotal: 0, branchesHit: 0, branchesTotal: 0, funcsHit: 0, funcsTotal: 0 };
  let found = false;
  for (const item of data) {
    const totals = item.totals as Record<string, Record<string, unknown>> | undefined;
    if (!totals) continue;
    found = true;
    addLlvmMetricTotals(acc, totals);
  }
  return found ? acc : null;
}

export function parseLlvmCovJson(filePath: string, relSource: string): CodeCoverageSummary | null {
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<string, unknown>;
    if (raw.type !== 'llvm.coverage.json.export' || !Array.isArray(raw.data)) return null;
    const acc = accumulateLlvmTotals(raw.data as Array<Record<string, unknown>>);
    if (!acc || acc.linesTotal === 0) return null;
    return {
      linesPct: ratioPct(acc.linesHit, acc.linesTotal),
      branchesPct: ratioPct(acc.branchesHit, acc.branchesTotal),
      functionsPct: ratioPct(acc.funcsHit, acc.funcsTotal),
      source: relSource,
      format: 'llvm-cov',
    };
  } catch {
    return null;
  }
}

export function collectTestResultsEntry(
  fullPath: string,
  rootDir: string,
  name: string,
  inTestResults: boolean,
  out: string[]
): void {
  if (inTestResults && name.toLowerCase() === 'coverage.cobertura.xml') {
    out.push(path.relative(rootDir, fullPath).replace(/\\/g, '/'));
  }
}

export function readSortedEntries(dir: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => canonicalSort(a.name, b.name));
  } catch {
    return [];
  }
}

export function safeStat(fullPath: string): fs.Stats | null {
  try {
    return fs.statSync(fullPath);
  } catch {
    return null;
  }
}

export function walkTestResultsCobertura(
  dir: string,
  rootDir: string,
  realRoot: string,
  excludes: readonly string[],
  out: string[],
  inTestResults = false,
  depth = 0
): void {
  if (depth > MAX_WALK_DEPTH) return;
  for (const entry of readSortedEntries(dir)) {
    const fullPath = path.join(dir, entry.name);
    if (!isSafeWithinRoot(fullPath, realRoot)) continue;
    const stat = safeStat(fullPath);
    if (!stat) continue;
    if (stat.isDirectory() && !excludes.includes(entry.name)) {
      walkTestResultsCobertura(fullPath, rootDir, realRoot, excludes, out, inTestResults || entry.name === 'TestResults', depth + 1);
    } else if (stat.isFile()) {
      collectTestResultsEntry(fullPath, rootDir, entry.name, inTestResults, out);
    }
  }
}

export function findDotNetTestResultsCobertura(
  rootDir: string,
  excludePatterns: readonly string[] = DEFAULT_COVERAGE_EXCLUDES
): string[] {
  if (!fs.existsSync(rootDir)) return [];
  const realRoot = safeRealpath(rootDir);
  if (!realRoot) return [];
  const found: string[] = [];
  walkTestResultsCobertura(rootDir, rootDir, realRoot, excludePatterns, found);
  return found.sort(canonicalSort);
}

export type CoverageParserFn = (filePath: string, relSource: string) => CodeCoverageSummary | null;

export function tryCandidates(
  rootDir: string,
  candidates: readonly string[],
  parser: CoverageParserFn,
  excludeVitestMidFlight: boolean
): CodeCoverageSummary | null {
  const realRoot = safeRealpath(rootDir);
  if (!realRoot) return null;
  for (const rel of candidates) {
    const full = path.join(rootDir, rel);
    if (!isSafeWithinRoot(full, realRoot)) continue;
    if (!fs.existsSync(full) || isVitestMidFlight(rel, full, excludeVitestMidFlight)) continue;
    const parsed = parser(full, rel);
    if (parsed) return parsed;
  }
  return null;
}

const ISTANBUL_CANDIDATES = ['coverage/coverage-summary.json', 'reports/coverage-summary.json'];
const LCOV_CANDIDATES = ['coverage/lcov.info', 'lcov.info', 'reports/lcov.info'];
const COBERTURA_CANDIDATES = [
  'coverage/coverage.cobertura.xml',
  'coverage.cobertura.xml',
  'reports/coverage.cobertura.xml',
  'coverage/coverage.xml',
  'coverage.xml',
  'reports/coverage.xml',
];
const JACOCO_CANDIDATES = [
  'coverage/jacoco.xml',
  'reports/jacoco.xml',
  'target/site/jacoco/jacoco.xml',
  'build/reports/jacoco/test/jacocoTestReport.xml',
  'jacoco.xml',
];
const GO_CANDIDATES = ['coverage/coverage.out', 'reports/coverage.out', 'coverage.out'];
const LLVM_CANDIDATES = ['coverage/llvm-cov.json', 'reports/llvm-cov.json', 'llvm-cov.json'];

export function buildCoveragePipelines(rootDir: string): Array<{ candidates: readonly string[]; parser: CoverageParserFn }> {
  return [
    { candidates: ISTANBUL_CANDIDATES, parser: parseIstanbulCoverageSummary },
    { candidates: LCOV_CANDIDATES, parser: parseLcovCoverage },
    { candidates: [...COBERTURA_CANDIDATES, ...findDotNetTestResultsCobertura(rootDir)], parser: parseCoberturaXmlCoverage },
    { candidates: JACOCO_CANDIDATES, parser: parseJacocoXmlCoverage },
    { candidates: GO_CANDIDATES, parser: parseGoCoverProfile },
    { candidates: LLVM_CANDIDATES, parser: parseLlvmCovJson },
  ];
}

export function readNormalizedCoverage(
  rootDir: string = process.cwd(),
  options: { excludeVitestMidFlight?: boolean } = {}
): CodeCoverageSummary | null {
  const excludeMidFlight = Boolean(options.excludeVitestMidFlight);
  for (const { candidates, parser } of buildCoveragePipelines(rootDir)) {
    const result = tryCandidates(rootDir, candidates, parser, excludeMidFlight);
    if (result) return result;
  }
  return null;
}

export function normalizeCovPath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
}

export function addCoveredLine(map: Map<string, Set<number>>, file: string, lineNo: number): void {
  let set = map.get(file);
  if (!set) {
    set = new Set<number>();
    map.set(file, set);
  }
  set.add(lineNo);
}

export function parseCoberturaCoveredLines(xml: string): Map<string, Set<number>> {
  const map = new Map<string, Set<number>>();
  const classRe = /<class\b[^>]*\bfilename="([^"]+)"[^>]*>([\s\S]*?)<\/class>/g;
  const lineRe = /<line\b[^>]*\bnumber="(\d+)"[^>]*\bhits="(\d+)"[^>]*\/?>/g;
  let clsMatch: RegExpExecArray | null;
  while ((clsMatch = classRe.exec(xml)) !== null) {
    const file = normalizeCovPath(clsMatch[1]);
    lineRe.lastIndex = 0;
    let lineMatch: RegExpExecArray | null;
    while ((lineMatch = lineRe.exec(clsMatch[2])) !== null) {
      if (Number(lineMatch[2]) > 0) addCoveredLine(map, file, Number(lineMatch[1]));
    }
  }
  return map;
}

export function parseLcovCoveredLines(raw: string): Map<string, Set<number>> {
  const map = new Map<string, Set<number>>();
  let currentFile = '';
  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith('SF:')) {
      currentFile = normalizeCovPath(line.slice(3).trim());
    } else if (currentFile && line.startsWith('DA:')) {
      const [ln, hits] = line.slice(3).split(',');
      if (Number(hits) > 0) addCoveredLine(map, currentFile, Number(ln));
    }
  }
  return map;
}

export function mergeCoveredLines(
  target: Map<string, Set<number>>,
  source: Map<string, Set<number>>
): void {
  for (const [file, lines] of source.entries()) {
    for (const lineNo of lines) {
      addCoveredLine(target, file, lineNo);
    }
  }
}

export function readXmlStringAttr(tag: string, attrName: string): string | undefined {
  const escaped = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = tag.match(new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`));
  if (!match) return undefined;
  return match[1] !== undefined ? match[1] : match[2];
}

export function isTagNameBoundary(ch: string | undefined): boolean {
  return ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '/' || ch === '>';
}

export function findNextTagStart(xml: string, openPrefix: string, start: number): number {
  let pos = start;
  while (pos < xml.length) {
    const idx = xml.indexOf(openPrefix, pos);
    if (idx === -1) return -1;
    if (isTagNameBoundary(xml[idx + openPrefix.length])) return idx;
    pos = idx + openPrefix.length;
  }
  return -1;
}

export function stripXmlComments(xml: string): string {
  const parts: string[] = [];
  let pos = 0;
  while (pos < xml.length) {
    const start = xml.indexOf('<!--', pos);
    if (start === -1) {
      parts.push(xml.slice(pos));
      break;
    }
    parts.push(xml.slice(pos, start));
    const end = xml.indexOf('-->', start + 4);
    if (end === -1) break;
    pos = end + 3;
  }
  return parts.join('');
}

export function findTagCloseIndex(xml: string, start: number): number {
  let quote: string | null = null;
  for (let i = start; i < xml.length; i++) {
    const ch = xml[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '>') return i;
  }
  return -1;
}

export function readNextXmlBlock(
  xml: string,
  openPrefix: string,
  closeToken: string,
  pos: number
): { block?: { openTag: string; body: string }; nextPos: number; done: boolean } {
  const openIdx = findNextTagStart(xml, openPrefix, pos);
  if (openIdx === -1) return { nextPos: pos, done: true };
  const gtIdx = findTagCloseIndex(xml, openIdx);
  if (gtIdx === -1) return { nextPos: pos, done: true };
  const openTag = xml.slice(openIdx, gtIdx + 1);
  if (openTag.endsWith('/>')) return { nextPos: gtIdx + 1, done: false };
  const closeIdx = xml.indexOf(closeToken, gtIdx + 1);
  if (closeIdx === -1) return { nextPos: pos, done: true };
  return {
    block: { openTag, body: xml.slice(gtIdx + 1, closeIdx) },
    nextPos: closeIdx + closeToken.length,
    done: false,
  };
}

export function scanXmlBlocks(
  xml: string,
  tagName: string
): Array<{ openTag: string; body: string }> {
  const cleaned = xml.includes('<!--') ? stripXmlComments(xml) : xml;
  const blocks: Array<{ openTag: string; body: string }> = [];
  const openPrefix = `<${tagName}`;
  const closeToken = `</${tagName}>`;
  let pos = 0;
  while (pos < cleaned.length) {
    const res = readNextXmlBlock(cleaned, openPrefix, closeToken, pos);
    if (res.done) break;
    if (res.block) blocks.push(res.block);
    pos = res.nextPos;
  }
  return blocks;
}

export function collectJacocoLineTags(body: string, file: string, map: Map<string, Set<number>>): void {
  const cleaned = body.includes('<!--') ? stripXmlComments(body) : body;
  let pos = 0;
  while (pos < cleaned.length) {
    const lineIdx = findNextTagStart(cleaned, '<line', pos);
    if (lineIdx === -1) break;
    const gtIdx = findTagCloseIndex(cleaned, lineIdx);
    if (gtIdx === -1) break;
    const lineTag = cleaned.slice(lineIdx, gtIdx + 1);
    const nr = readXmlAttr(lineTag, 'nr');
    const ci = readXmlAttr(lineTag, 'ci');
    if (nr !== undefined && ci !== undefined && ci > 0) addCoveredLine(map, file, nr);
    pos = gtIdx + 1;
  }
}

export function collectJacocoSourcefileLines(
  pkgName: string,
  pkgBody: string,
  map: Map<string, Set<number>>
): void {
  for (const sfBlock of scanXmlBlocks(pkgBody, 'sourcefile')) {
    const sourcefile = readXmlStringAttr(sfBlock.openTag, 'name');
    if (!sourcefile) continue;
    const file = normalizeCovPath(pkgName ? `${pkgName}/${sourcefile}` : sourcefile);
    collectJacocoLineTags(sfBlock.body, file, map);
  }
}

export function parseJacocoCoveredLines(xml: string): Map<string, Set<number>> {
  const map = new Map<string, Set<number>>();
  for (const pkgBlock of scanXmlBlocks(xml, 'package')) {
    const pkgName = readXmlStringAttr(pkgBlock.openTag, 'name') ?? '';
    collectJacocoSourcefileLines(pkgName, pkgBlock.body, map);
  }
  return map;
}

export function isValidGoRange(startLine: number, endLine: number, count: number): boolean {
  const intsValid = Number.isSafeInteger(startLine) && Number.isSafeInteger(endLine) && Number.isSafeInteger(count);
  return intsValid && startLine >= 1 && startLine <= endLine && endLine - startLine <= MAX_GO_COVER_SPAN;
}

export function parseGoCoverLineRange(
  raw: string
): { file: string; startLine: number; endLine: number; count: number } | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('mode:')) return null;
  const parts = trimmed.split(/\s+/);
  const colonIdx = parts.length >= 3 ? parts[0].lastIndexOf(':') : -1;
  if (colonIdx <= 0) return null;
  const rangeParts = parts[0].slice(colonIdx + 1).split(',');
  if (rangeParts.length !== 2) return null;
  const startTok = rangeParts[0].split('.')[0];
  const endTok = rangeParts[1].split('.')[0];
  const countTok = parts[2];
  if (!/^\d+$/.test(startTok) || !/^\d+$/.test(endTok) || !/^\d+$/.test(countTok)) return null;
  const startLine = Number(startTok);
  const endLine = Number(endTok);
  const count = Number(countTok);
  if (!isValidGoRange(startLine, endLine, count)) return null;
  return { file: parts[0].slice(0, colonIdx), startLine, endLine, count };
}

export function parseGoCoverProfileLines(raw: string): Map<string, Set<number>> {
  const map = new Map<string, Set<number>>();
  const lines = raw.split(/\r?\n/);
  if (!lines.some((l) => l.trim().startsWith('mode:'))) return map;
  let expandedCount = 0;
  for (const line of lines) {
    if (expandedCount >= MAX_TOTAL_GO_COVER_LINES) break;
    const parsed = parseGoCoverLineRange(line);
    if (!parsed || parsed.count <= 0) continue;
    const file = normalizeCovPath(parsed.file);
    for (let ln = parsed.startLine; ln <= parsed.endLine && expandedCount < MAX_TOTAL_GO_COVER_LINES; ln++) {
      addCoveredLine(map, file, ln);
      expandedCount++;
    }
  }
  return map;
}

export function mergeCandidateCoveredLines(
  rootDir: string,
  realRoot: string,
  candidates: readonly string[],
  parser: (raw: string) => Map<string, Set<number>>,
  target: Map<string, Set<number>>
): void {
  for (const rel of candidates) {
    const full = path.join(rootDir, rel);
    if (!isSafeWithinRoot(full, realRoot)) continue;
    try {
      const parsed = parser(fs.readFileSync(full, 'utf-8'));
      if (parsed.size > 0) mergeCoveredLines(target, parsed);
    } catch {
      // ignore missing or unreadable coverage candidate
    }
  }
}

export function readCoveredLinesByFile(
  rootDir: string,
  excludePatterns?: readonly string[]
): Map<string, Set<number>> | null {
  const realRoot = safeRealpath(rootDir);
  if (!realRoot) return null;
  const merged = new Map<string, Set<number>>();
  const coberturaCandidates = [
    ...COBERTURA_CANDIDATES,
    ...findDotNetTestResultsCobertura(rootDir, excludePatterns),
  ];
  mergeCandidateCoveredLines(rootDir, realRoot, LCOV_CANDIDATES, parseLcovCoveredLines, merged);
  mergeCandidateCoveredLines(rootDir, realRoot, coberturaCandidates, parseCoberturaCoveredLines, merged);
  mergeCandidateCoveredLines(rootDir, realRoot, JACOCO_CANDIDATES, parseJacocoCoveredLines, merged);
  mergeCandidateCoveredLines(rootDir, realRoot, GO_CANDIDATES, parseGoCoverProfileLines, merged);
  return merged.size > 0 ? merged : null;
}
