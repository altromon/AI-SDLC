/**
 * AI-SDLC: Gate 15 — Architecture Verification Coverage & Boundary Fitness Engine
 * Cites: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY,
 *        PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION,
 *        ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS,
 *        TSK-098-02
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  buildCodeGraphDocumentSync,
  collectOutgoingTargets,
  type SyncCodeGraphBuildResult,
} from '../code-graph/sync-index.js';
import {
  verifyVerificationEvidenceWithTargets,
  type VerificationEvidenceTargetsResult,
} from '../pdac/validators-citations-evidence.js';
import { parseSafeYamlFrontmatter } from '../pdac/yaml-frontmatter.js';
import type {
  ArchitectureArtifactAuditItem,
  ArchitectureVerificationOptions,
  ArchitectureVerificationResult,
  ArchitectureVerificationViolation,
  ArchitectureViolationCode,
} from '../types/index.js';
import { isPolyglotTestArtifact } from './test-discovery.js';

const ARCH_DIRS = ['architecture', 'docs/architecture', 'specs/architecture'] as const;
const FORBIDDEN_TEST_PREFIXES = ['architecture/', 'docs/architecture/', 'specs/architecture/', 'specs/product/'];
const TEST_SCAN_EXCLUDED_DIRS = new Set([
  '.git', 'node_modules', '.aisdlc', 'dist', 'build', 'coverage', 'target', '.venv', 'venv', 'bin', 'obj',
]);
const ALLOWED_ARCH_TYPES = new Set([
  'architecture-introduction', 'architecture-constraints', 'context-and-scope',
  'solution-strategy', 'building-blocks-level-1', 'level-1-whitebox', 'component',
  'runtime-view', 'deployment-view', 'cross-cutting-concepts',
  'architecture-decision-record', 'quality-requirements', 'risks-and-technical-debt',
  'architecture-glossary', 'glossary',
]);
const VALID_VERIFICATION_KINDS = new Set([
  'fitness-function', 'contract-test', 'e2e', 'bdd', 'infra-test', 'performance', 'non-executable',
]);
const EXECUTABLE_CMP_TYPES = new Set(['service', 'dll', 'function']);
const MAX_GLOB_LENGTH = 256;
const MAX_ARRAY_ITEMS = 64;
const MAX_GLOBSTAR_SEGMENTS = 2;
const MAX_WILDCARDS_PER_SEGMENT = 4;
const MAX_TEST_FILE_BYTES = 2 * 1024 * 1024;
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const PRINTABLE_NON_WS_RE = /[^\s\u0000-\u001f\u007f]/;
const EXTGLOB_RE = /[@!?+*]\(/;
const TOKEN_CHAR_RE = /[A-Za-z0-9_-]/;

export interface DiscoveredArchFile {
  relPath: string;
  fullPath: string;
  symlinkEscape?: boolean;
}

export interface ConfinedPathCheck {
  ok: boolean;
  fullPath?: string;
  reason?: string;
}

export function normalizeDrivePath(p: string): string {
  const norm = path.resolve(p).replace(/\\/g, '/');
  return /^[A-Z]:\//.test(norm) ? norm[0].toLowerCase() + norm.slice(1) : norm;
}

export function hasUnsafeRelPathSyntax(relPath: string): string | null {
  if (!relPath || relPath.length > MAX_GLOB_LENGTH) return 'Path reference is empty or exceeds maximum length';
  if (CONTROL_CHAR_RE.test(relPath) || relPath.includes('\\')) return 'Path reference contains disallowed characters';
  if (relPath.startsWith('/') || /^[A-Za-z]:/.test(relPath)) return 'Path reference must be workspace-relative POSIX';
  const segs = relPath.split('/');
  if (segs.includes('..') || segs.includes('.git')) return 'Path reference contains disallowed traversal or .git segment';
  return null;
}

export function walkAncestorsNoSymlink(rootDir: string, relPath: string): ConfinedPathCheck {
  let cursor = path.resolve(rootDir);
  for (const seg of relPath.split('/').filter(Boolean)) {
    cursor = path.join(cursor, seg);
    if (!fs.existsSync(cursor)) return { ok: false, reason: 'Referenced path does not exist' };
    if (fs.lstatSync(cursor).isSymbolicLink()) return { ok: false, reason: 'Symbolic links are disallowed in path reference' };
  }
  return { ok: true, fullPath: cursor };
}

export function assertAllAncestorConfinedFile(rootDir: string, relPath: string): ConfinedPathCheck {
  const syntaxErr = hasUnsafeRelPathSyntax(relPath);
  if (syntaxErr) return { ok: false, reason: syntaxErr };
  try {
    const walked = walkAncestorsNoSymlink(rootDir, relPath);
    if (!walked.ok || !walked.fullPath) return walked;
    const realRoot = normalizeDrivePath(fs.realpathSync(rootDir));
    const prefix = realRoot.endsWith('/') ? realRoot : `${realRoot}/`;
    const realTarget = normalizeDrivePath(fs.realpathSync(walked.fullPath));
    if (!realTarget.startsWith(prefix)) return { ok: false, reason: 'Path escapes confined workspace root' };
    if (realTarget.slice(prefix.length).split('/').includes('.git')) {
      return { ok: false, reason: 'Path targets disallowed .git directory' };
    }
    return walked;
  } catch {
    return { ok: false, reason: 'Path failed confinement verification' };
  }
}

export function walkArchDir(rootDir: string, dirPath: string, results: DiscoveredArchFile[]): void {
  if (!fs.existsSync(dirPath)) return;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name === 'templates' || entry.name.endsWith('.template.md')) continue;
    const full = path.join(dirPath, entry.name);
    const rel = path.relative(rootDir, full).replace(/\\/g, '/');
    if (entry.isSymbolicLink()) results.push({ relPath: rel, fullPath: full, symlinkEscape: true });
    else if (entry.isDirectory()) walkArchDir(rootDir, full, results);
    else if (entry.isFile() && entry.name.endsWith('.md')) results.push({ relPath: rel, fullPath: full });
  }
}

export function discoverArchitectureArtifacts(rootDir: string): DiscoveredArchFile[] {
  const found: DiscoveredArchFile[] = [];
  for (const dirRel of ARCH_DIRS) {
    const dirFull = path.join(rootDir, dirRel);
    if (!fs.existsSync(dirFull)) continue;
    if (fs.lstatSync(dirFull).isSymbolicLink()) {
      found.push({ relPath: dirRel, fullPath: dirFull, symlinkEscape: true });
      continue;
    }
    walkArchDir(rootDir, dirFull, found);
  }
  return found.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

export function validateGlobSegments(segs: readonly string[]): string | null {
  const globstarCount = segs.filter((s) => s === '**').length;
  if (globstarCount > MAX_GLOBSTAR_SEGMENTS) {
    return `Boundary glob exceeds max ${MAX_GLOBSTAR_SEGMENTS} globstar segments`;
  }
  for (const seg of segs) {
    if (seg !== '**' && seg.split('*').length - 1 > MAX_WILDCARDS_PER_SEGMENT) {
      return `Boundary glob segment exceeds max ${MAX_WILDCARDS_PER_SEGMENT} wildcards`;
    }
  }
  return null;
}

export function validateBoundaryGlobPattern(pattern: unknown): string | null {
  if (typeof pattern !== 'string') return 'Boundary glob must be a string';
  const syntaxErr = hasUnsafeRelPathSyntax(pattern);
  if (syntaxErr) return syntaxErr;
  if (pattern.includes('{') || pattern.includes('}') || EXTGLOB_RE.test(pattern)) {
    return 'Boundary glob contains disallowed brace or extglob expansion';
  }
  if (pattern.includes('**/**')) return 'Boundary glob contains disallowed adjacent globstars';
  return validateGlobSegments(pattern.split('/'));
}

export function matchSegmentLinear(pattern: string, text: string): boolean {
  let p = 0;
  let t = 0;
  let starIdx = -1;
  let matchIdx = 0;
  while (t < text.length) {
    if (p < pattern.length && (pattern[p] === '?' || pattern[p] === text[t])) { p++; t++; }
    else if (p < pattern.length && pattern[p] === '*') { starIdx = p++; matchIdx = t; }
    else if (starIdx !== -1) { p = starIdx + 1; t = ++matchIdx; }
    else return false;
  }
  while (p < pattern.length && pattern[p] === '*') p++;
  return p === pattern.length;
}

export function matchSegmentsLinear(pSegs: readonly string[], cSegs: readonly string[]): boolean {
  let pi = 0;
  let ci = 0;
  let starPi = -1;
  let starCi = 0;
  while (ci < cSegs.length) {
    if (pi < pSegs.length && pSegs[pi] === '**') { starPi = pi++; starCi = ci; }
    else if (pi < pSegs.length && matchSegmentLinear(pSegs[pi], cSegs[ci])) { pi++; ci++; }
    else if (starPi !== -1) { pi = starPi + 1; ci = ++starCi; }
    else return false;
  }
  while (pi < pSegs.length && pSegs[pi] === '**') pi++;
  return pi === pSegs.length;
}

export function matchSafeGlob(pattern: string, candidatePath: string): boolean {
  if (validateBoundaryGlobPattern(pattern) !== null) return false;
  const pSegs = pattern.split('/').filter(Boolean);
  const cSegs = candidatePath.replace(/\\/g, '/').split('/').filter(Boolean);
  return matchSegmentsLinear(pSegs, cSegs);
}

export function containsTokenOnBoundary(content: string, token: string): boolean {
  if (!token) return false;
  let from = 0;
  while (from <= content.length - token.length) {
    const idx = content.indexOf(token, from);
    if (idx === -1) return false;
    const beforeOk = idx === 0 || !TOKEN_CHAR_RE.test(content[idx - 1]);
    const afterPos = idx + token.length;
    const afterOk = afterPos >= content.length || !TOKEN_CHAR_RE.test(content[afterPos]);
    if (beforeOk && afterOk) return true;
    from = idx + 1;
  }
  return false;
}

export function isDisallowedTestPath(relPosix: string): boolean {
  return FORBIDDEN_TEST_PREFIXES.some((prefix) => relPosix.startsWith(prefix));
}

export function processTestScanEntry(
  rootDir: string,
  currentDir: string,
  entry: fs.Dirent,
  customTestPatterns: readonly string[] | undefined,
  out: string[]
): void {
  if (entry.isSymbolicLink()) return;
  const full = path.join(currentDir, entry.name);
  const rel = path.relative(rootDir, full).replace(/\\/g, '/');
  if (entry.isDirectory()) {
    if (!TEST_SCAN_EXCLUDED_DIRS.has(entry.name) && !isDisallowedTestPath(`${rel}/`)) {
      collectTestFilesForScan(rootDir, full, customTestPatterns, out);
    }
    return;
  }
  if (entry.isFile() && !isDisallowedTestPath(rel) && isPolyglotTestArtifact(rel, customTestPatterns)) {
    out.push(rel);
  }
}

export function collectTestFilesForScan(
  rootDir: string,
  currentDir: string,
  customTestPatterns: readonly string[] | undefined,
  out: string[]
): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return;
  }
  for (const entry of entries) processTestScanEntry(rootDir, currentDir, entry, customTestPatterns, out);
}

export function indexIdsInTestFile(
  rootDir: string,
  rel: string,
  discoveredIds: ReadonlySet<string>,
  matches: Map<string, string[]>
): void {
  const check = assertAllAncestorConfinedFile(rootDir, rel);
  if (!check.ok || !check.fullPath) return;
  try {
    const stat = fs.statSync(check.fullPath);
    if (!stat.isFile() || stat.size > MAX_TEST_FILE_BYTES) return;
    const content = fs.readFileSync(check.fullPath, 'utf-8');
    for (const id of discoveredIds) {
      if (!containsTokenOnBoundary(content, id)) continue;
      const list = matches.get(id) ?? [];
      list.push(rel);
      matches.set(id, list);
    }
  } catch {
    // Skip unreadable files
  }
}

export function scanWorkspaceTestsForArchitectureIds(
  rootDir: string,
  discoveredIds: ReadonlySet<string>,
  customTestPatterns?: readonly string[]
): Map<string, string[]> {
  const matches = new Map<string, string[]>();
  if (discoveredIds.size === 0) return matches;
  const testFiles: string[] = [];
  collectTestFilesForScan(rootDir, rootDir, customTestPatterns, testFiles);
  for (const rel of testFiles) indexIdsInTestFile(rootDir, rel, discoveredIds, matches);
  return matches;
}

export function makeViolation(
  code: ArchitectureViolationCode,
  artifactId: string,
  artifactType: string,
  file: string,
  ruleKind: 'frontmatter' | 'verification' | 'architecture-boundaries',
  message: string,
  extra?: Partial<Pick<ArchitectureVerificationViolation, 'checkId' | 'jsonPointer' | 'sourceFile' | 'targetImport'>>
): ArchitectureVerificationViolation {
  return { code, artifactId, artifactType, file, ruleKind, message, ...extra };
}

export interface VerificationEvalContext {
  rootDir: string;
  artifactId: string;
  artifactType: string;
  relPath: string;
  customTestPatterns?: readonly string[];
  featureTagMap?: ReadonlyMap<string, readonly string[]>;
  workspaceTestMatches: ReadonlyMap<string, string[]>;
  evidence: VerificationEvidenceTargetsResult | null;
  enforceEvidence: boolean;
}

export function isReferencedTestValid(
  rawPath: string,
  fullPath: string,
  checkId: string,
  ctx: VerificationEvalContext,
  violations: ArchitectureVerificationViolation[]
): boolean {
  if (isDisallowedTestPath(rawPath) || !isPolyglotTestArtifact(rawPath, ctx.customTestPatterns)) {
    violations.push(makeViolation('MISSING_TEST_LINKAGE', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'verified-by-tests must reference a valid test or feature artifact', { checkId }));
    return false;
  }
  const content = fs.readFileSync(fullPath, 'utf-8');
  if (containsTokenOnBoundary(content, checkId) || containsTokenOnBoundary(content, ctx.artifactId)) return true;
  violations.push(makeViolation('MISSING_TEST_LINKAGE', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'Referenced test file does not cite check or artifact ID on token boundaries', { checkId }));
  return false;
}

export function verifySingleExplicitTestPath(
  rawPath: unknown,
  checkId: string,
  ctx: VerificationEvalContext,
  violations: ArchitectureVerificationViolation[]
): boolean {
  if (typeof rawPath !== 'string') {
    violations.push(makeViolation('UNSAFE_PATH_REFERENCE', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'verified-by-tests entry must be a string', { checkId }));
    return false;
  }
  const confined = assertAllAncestorConfinedFile(ctx.rootDir, rawPath);
  if (!confined.ok || !confined.fullPath) {
    const code = confined.reason === 'Referenced path does not exist' ? 'MISSING_TEST_LINKAGE' : 'UNSAFE_PATH_REFERENCE';
    violations.push(makeViolation(code, ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', confined.reason || 'Unsafe test path', { checkId }));
    return false;
  }
  return isReferencedTestValid(rawPath, confined.fullPath, checkId, ctx, violations);
}

export function verifyExplicitTestPaths(
  paths: unknown,
  checkId: string,
  ctx: VerificationEvalContext,
  violations: ArchitectureVerificationViolation[]
): boolean {
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > MAX_ARRAY_ITEMS) {
    violations.push(makeViolation('INVALID_VERIFICATION_CONTRACT', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'verified-by-tests must be a non-empty bounded array', { checkId }));
    return false;
  }
  let linked = false;
  for (const rawPath of paths) {
    if (verifySingleExplicitTestPath(rawPath, checkId, ctx, violations)) linked = true;
  }
  return linked;
}

export function hasImplicitTestLinkage(checkId: string, ctx: VerificationEvalContext): boolean {
  if ((ctx.workspaceTestMatches.get(checkId)?.length ?? 0) > 0) return true;
  if ((ctx.workspaceTestMatches.get(ctx.artifactId)?.length ?? 0) > 0) return true;
  const checkTags = ctx.featureTagMap?.get(checkId);
  const artTags = ctx.featureTagMap?.get(ctx.artifactId);
  return Boolean((checkTags && checkTags.length > 0) || (artTags && artTags.length > 0));
}

export function hasActiveEvidence(checkId: string, ctx: VerificationEvalContext): boolean {
  if (!ctx.enforceEvidence) return true;
  if (!ctx.evidence) return false;
  if (ctx.evidence.passedTargetIds.has(ctx.artifactId)) return true;
  return Boolean(ctx.evidence.passedCheckAnchors.get(ctx.artifactId)?.has(checkId));
}

export function evaluateExecutableEntry(
  rec: Record<string, unknown>,
  checkId: string,
  ctx: VerificationEvalContext,
  violations: ArchitectureVerificationViolation[],
  counts: { executable: number; verified: number; nonExecutable: number }
): void {
  counts.executable++;
  const hasExplicit = rec['verified-by-tests'] !== undefined;
  const linked = hasExplicit
    ? verifyExplicitTestPaths(rec['verified-by-tests'], checkId, ctx, violations)
    : hasImplicitTestLinkage(checkId, ctx);
  if (!linked && !hasExplicit) {
    violations.push(makeViolation('MISSING_TEST_LINKAGE', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'Executable architecture verification check has no linked test or feature file', { checkId }));
  }
  const evidenced = hasActiveEvidence(checkId, ctx);
  if (!evidenced) {
    violations.push(makeViolation('MISSING_VERIFICATION_EVIDENCE', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'Executable architecture verification check lacks fresh passing verification evidence', { checkId }));
  }
  if (linked && evidenced) counts.verified++;
}

export function evaluateNonExecutableEntry(
  rec: Record<string, unknown>,
  checkId: string,
  idx: number,
  ctx: VerificationEvalContext,
  violations: ArchitectureVerificationViolation[],
  counts: { executable: number; verified: number; nonExecutable: number }
): void {
  counts.nonExecutable++;
  const rationale = typeof rec.rationale === 'string' ? rec.rationale : '';
  if (!PRINTABLE_NON_WS_RE.test(rationale)) {
    violations.push(makeViolation('MISSING_NON_EXECUTABLE_RATIONALE', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'Non-executable verification entry requires a printable non-whitespace rationale', { checkId, jsonPointer: `/verification/${idx}/rationale` }));
  }
}

export function parseVerificationEntryFields(
  entry: unknown,
  idx: number
): { rec: Record<string, unknown>; checkId: string; kind: string; rule: string } | null {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
  const rec = entry as Record<string, unknown>;
  const rawId = typeof rec.id === 'string' ? rec.id.trim() : '';
  return {
    rec,
    checkId: rawId || `CHECK-${idx}`,
    kind: typeof rec.kind === 'string' ? rec.kind : '',
    rule: typeof rec.rule === 'string' ? rec.rule : '',
  };
}

export function evaluateSingleVerificationEntry(
  entry: unknown,
  idx: number,
  ctx: VerificationEvalContext,
  violations: ArchitectureVerificationViolation[],
  counts: { executable: number; verified: number; nonExecutable: number }
): void {
  const fields = parseVerificationEntryFields(entry, idx);
  if (!fields) {
    violations.push(makeViolation('INVALID_VERIFICATION_CONTRACT', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'Verification entry must be an object', { jsonPointer: `/verification/${idx}` }));
    return;
  }
  if (!VALID_VERIFICATION_KINDS.has(fields.kind) || !PRINTABLE_NON_WS_RE.test(fields.rule)) {
    violations.push(makeViolation('INVALID_VERIFICATION_CONTRACT', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'Verification entry has invalid kind or blank rule', { checkId: fields.checkId, jsonPointer: `/verification/${idx}` }));
    return;
  }
  if (fields.kind === 'non-executable') evaluateNonExecutableEntry(fields.rec, fields.checkId, idx, ctx, violations, counts);
  else evaluateExecutableEntry(fields.rec, fields.checkId, ctx, violations, counts);
}

export function evaluateArchitectureVerificationEntries(
  rawVerification: unknown,
  ctx: VerificationEvalContext,
  violations: ArchitectureVerificationViolation[]
): { executableChecks: number; verifiedExecutableChecks: number; nonExecutableChecks: number } {
  const counts = { executable: 0, verified: 0, nonExecutable: 0 };
  if (!Array.isArray(rawVerification) || rawVerification.length === 0 || rawVerification.length > MAX_ARRAY_ITEMS) {
    violations.push(makeViolation('INVALID_VERIFICATION_CONTRACT', ctx.artifactId, ctx.artifactType, ctx.relPath, 'verification', 'Architecture artifact must declare a non-empty bounded verification[] array', { jsonPointer: '/verification' }));
    return { executableChecks: 0, verifiedExecutableChecks: 0, nonExecutableChecks: 0 };
  }
  rawVerification.forEach((entry, idx) => evaluateSingleVerificationEntry(entry, idx, ctx, violations, counts));
  return {
    executableChecks: counts.executable,
    verifiedExecutableChecks: counts.verified,
    nonExecutableChecks: counts.nonExecutable,
  };
}

export function validateGlobList(
  raw: unknown,
  fieldName: string,
  artifactId: string,
  artifactType: string,
  relPath: string,
  violations: ArchitectureVerificationViolation[]
): string[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_ARRAY_ITEMS) {
    violations.push(makeViolation('UNSAFE_BOUNDARY_GLOB', artifactId, artifactType, relPath, 'architecture-boundaries', `${fieldName} must be an array with at most ${MAX_ARRAY_ITEMS} entries`));
    return null;
  }
  const valid: string[] = [];
  for (const item of raw) {
    const err = validateBoundaryGlobPattern(item);
    if (err) violations.push(makeViolation('UNSAFE_BOUNDARY_GLOB', artifactId, artifactType, relPath, 'architecture-boundaries', `${fieldName}: ${err}`));
    else valid.push(item as string);
  }
  return valid.length === raw.length ? valid : null;
}

export function checkTargetAgainstBoundaryRules(
  srcFile: string,
  target: string,
  isWorkspaceTarget: boolean,
  matchedSet: ReadonlySet<string>,
  allowedDeps: string[] | undefined,
  forbiddenDeps: string[],
  meta: { artifactId: string; artifactType: string; relPath: string },
  violations: ArchitectureVerificationViolation[]
): void {
  if (forbiddenDeps.some((g) => matchSafeGlob(g, target))) {
    violations.push(makeViolation('FORBIDDEN_DEPENDENCY_IMPORT', meta.artifactId, meta.artifactType, meta.relPath, 'architecture-boundaries', `Forbidden dependency import detected from ${srcFile}`, { sourceFile: srcFile, targetImport: target }));
  }
  if (isWorkspaceTarget && allowedDeps !== undefined && !matchedSet.has(target)) {
    if (!allowedDeps.some((g) => matchSafeGlob(g, target))) {
      violations.push(makeViolation('DISALLOWED_DEPENDENCY_IMPORT', meta.artifactId, meta.artifactType, meta.relPath, 'architecture-boundaries', `Disallowed cross-component workspace import detected from ${srcFile}`, { sourceFile: srcFile, targetImport: target }));
    }
  }
}

export interface ParsedBoundaries {
  sourcePaths: string[];
  allowedDeps: string[] | undefined;
  forbiddenDeps: string[];
}

export function parseValidatedBoundaries(
  bounds: Record<string, unknown>,
  artifactId: string,
  relPath: string,
  violations: ArchitectureVerificationViolation[]
): ParsedBoundaries | null {
  const sourcePaths = validateGlobList(bounds['source-paths'], 'source-paths', artifactId, 'component', relPath, violations);
  const allowedDeps = bounds['allowed-dependencies'] !== undefined
    ? validateGlobList(bounds['allowed-dependencies'], 'allowed-dependencies', artifactId, 'component', relPath, violations)
    : undefined;
  const forbiddenDeps = bounds['forbidden-dependencies'] !== undefined
    ? validateGlobList(bounds['forbidden-dependencies'], 'forbidden-dependencies', artifactId, 'component', relPath, violations)
    : [];
  if (!sourcePaths || allowedDeps === null || forbiddenDeps === null) return null;
  if (sourcePaths.length === 0) {
    violations.push(makeViolation('INVALID_VERIFICATION_CONTRACT', artifactId, 'component', relPath, 'architecture-boundaries', 'source-paths must contain at least one glob pattern'));
    return null;
  }
  return { sourcePaths, allowedDeps, forbiddenDeps };
}

export function checkMatchedSourcesAgainstGraph(
  matched: readonly string[],
  parsed: ParsedBoundaries,
  graph: SyncCodeGraphBuildResult,
  meta: { artifactId: string; artifactType: string; relPath: string },
  violations: ArchitectureVerificationViolation[]
): void {
  const matchedSet = new Set(matched);
  for (const srcFile of matched) {
    const out = collectOutgoingTargets(srcFile, graph.doc, graph.context);
    out.workspaceTargets.forEach((t) => checkTargetAgainstBoundaryRules(srcFile, t, true, matchedSet, parsed.allowedDeps, parsed.forbiddenDeps, meta, violations));
    out.externalSpecifiers.forEach((e) => checkTargetAgainstBoundaryRules(srcFile, e, false, matchedSet, parsed.allowedDeps, parsed.forbiddenDeps, meta, violations));
  }
}

export function enforceGraphBoundaries(
  parsed: ParsedBoundaries,
  artifactId: string,
  relPath: string,
  graph: SyncCodeGraphBuildResult,
  violations: ArchitectureVerificationViolation[]
): { boundaryRulesChecked: number; matchedSourceFiles: number } {
  if (graph.truncated) {
    violations.push(makeViolation('CODE_GRAPH_INDEX_TRUNCATED', artifactId, 'component', relPath, 'architecture-boundaries', 'Fresh code-graph scan exceeded MAX_INDEX_FILES limit; boundary check failed closed'));
    return { boundaryRulesChecked: 1, matchedSourceFiles: 0 };
  }
  const matched = Object.keys(graph.doc.nodes).filter((p) => parsed.sourcePaths.some((g) => matchSafeGlob(g, p)));
  if (matched.length === 0) {
    violations.push(makeViolation('ZERO_MATCH_SOURCE_PATHS', artifactId, 'component', relPath, 'architecture-boundaries', 'architecture-boundaries source-paths matched zero workspace source files'));
    return { boundaryRulesChecked: 1, matchedSourceFiles: 0 };
  }
  checkMatchedSourcesAgainstGraph(matched, parsed, graph, { artifactId, artifactType: 'component', relPath }, violations);
  const rulesCount = 1 + (parsed.allowedDeps !== undefined ? 1 : 0) + (parsed.forbiddenDeps.length > 0 ? 1 : 0);
  return { boundaryRulesChecked: rulesCount, matchedSourceFiles: matched.length };
}

export function checkMissingBoundaries(
  implType: string,
  artifactId: string,
  relPath: string,
  violations: ArchitectureVerificationViolation[]
): { boundaryRulesChecked: number; matchedSourceFiles: number } {
  if (EXECUTABLE_CMP_TYPES.has(implType)) {
    violations.push(makeViolation('INVALID_VERIFICATION_CONTRACT', artifactId, 'component', relPath, 'architecture-boundaries', 'Executable component is missing required architecture-boundaries'));
  }
  return { boundaryRulesChecked: 0, matchedSourceFiles: 0 };
}

export function evaluateComponentBoundaries(
  data: Record<string, unknown>,
  artifactId: string,
  relPath: string,
  getGraph: () => SyncCodeGraphBuildResult,
  violations: ArchitectureVerificationViolation[]
): { boundaryRulesChecked: number; matchedSourceFiles: number } {
  const implType = String(data['implementation-type'] ?? '');
  if (implType === 'composite' && data.level !== 1) {
    violations.push(makeViolation('INVALID_VERIFICATION_CONTRACT', artifactId, 'component', relPath, 'architecture-boundaries', 'Composite component must declare level: 1'));
  }
  const rawBounds = data['architecture-boundaries'];
  if (rawBounds === undefined) return checkMissingBoundaries(implType, artifactId, relPath, violations);
  if (!rawBounds || typeof rawBounds !== 'object' || Array.isArray(rawBounds)) {
    violations.push(makeViolation('INVALID_VERIFICATION_CONTRACT', artifactId, 'component', relPath, 'architecture-boundaries', 'architecture-boundaries must be an object'));
    return { boundaryRulesChecked: 0, matchedSourceFiles: 0 };
  }
  const parsed = parseValidatedBoundaries(rawBounds as Record<string, unknown>, artifactId, relPath, violations);
  return parsed ? enforceGraphBoundaries(parsed, artifactId, relPath, getGraph(), violations) : { boundaryRulesChecked: 0, matchedSourceFiles: 0 };
}

export interface ParsedDiscoveredArtifact {
  relPath: string;
  id: string;
  type: string;
  data: Record<string, unknown>;
}

export function makeFailedAuditItem(
  relPath: string,
  code: ArchitectureViolationCode,
  message: string,
  id = 'UNKNOWN',
  type = 'unknown'
): ArchitectureArtifactAuditItem {
  const v = makeViolation(code, id, type, relPath, 'frontmatter', message);
  return { id, type, file: relPath, executableChecks: 0, verifiedExecutableChecks: 0, nonExecutableChecks: 0, boundaryRulesChecked: 0, matchedSourceFiles: 0, status: 'FAILED', violations: [v] };
}

export function collectExecutableIds(parsedList: readonly ParsedDiscoveredArtifact[]): { ids: Set<string>; hasExecutable: boolean } {
  const ids = new Set<string>();
  let hasExecutable = false;
  for (const item of parsedList) {
    ids.add(item.id);
    const entries = Array.isArray(item.data.verification) ? item.data.verification : [];
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      if (typeof rec.id === 'string' && rec.id.trim()) ids.add(rec.id.trim());
      if (typeof rec.kind === 'string' && rec.kind !== 'non-executable') hasExecutable = true;
    }
  }
  return { ids, hasExecutable };
}

export function validateParsedMetadata(relPath: string, data: Record<string, unknown>): { parsed?: ParsedDiscoveredArtifact; failedItem?: ArchitectureArtifactAuditItem } {
  const id = typeof data.id === 'string' ? data.id.trim() : '';
  const type = typeof data.type === 'string' ? data.type.trim() : '';
  if (!id) return { failedItem: makeFailedAuditItem(relPath, 'INVALID_FRONTMATTER', "Architecture artifact is missing required 'id' field", 'UNKNOWN', type || 'unknown') };
  if (!ALLOWED_ARCH_TYPES.has(type)) {
    return { failedItem: makeFailedAuditItem(relPath, 'INVALID_FRONTMATTER', `Architecture artifact has unmapped or disallowed type '${type}'`, id, type || 'unknown') };
  }
  return { parsed: { relPath, id, type, data } };
}

export function parseSingleDiscoveredFile(
  rootDir: string,
  disc: DiscoveredArchFile
): { parsed?: ParsedDiscoveredArtifact; failedItem?: ArchitectureArtifactAuditItem } {
  if (disc.symlinkEscape) {
    return { failedItem: makeFailedAuditItem(disc.relPath, 'UNSAFE_PATH_REFERENCE', 'Architecture artifact path contains a disallowed symbolic link') };
  }
  const confined = assertAllAncestorConfinedFile(rootDir, disc.relPath);
  if (!confined.ok || !confined.fullPath) {
    return { failedItem: makeFailedAuditItem(disc.relPath, 'UNSAFE_PATH_REFERENCE', confined.reason || 'Architecture artifact failed confinement check') };
  }
  const res = parseSafeYamlFrontmatter(fs.readFileSync(confined.fullPath, 'utf-8'), disc.relPath);
  if (!res.ok || !res.data) {
    return { failedItem: makeFailedAuditItem(disc.relPath, 'INVALID_FRONTMATTER', res.diagnostics[0]?.message || 'Missing or malformed YAML frontmatter') };
  }
  return validateParsedMetadata(disc.relPath, res.data);
}

export interface SharedRunContext {
  rootDir: string;
  options: ArchitectureVerificationOptions;
  testMatches: ReadonlyMap<string, string[]>;
  evidence: VerificationEvidenceTargetsResult | null;
  getGraph: () => SyncCodeGraphBuildResult;
}

export function evaluateParsedArtifactItem(
  item: ParsedDiscoveredArtifact,
  run: SharedRunContext
): ArchitectureArtifactAuditItem {
  const itemViolations: ArchitectureVerificationViolation[] = [];
  const evalCtx: VerificationEvalContext = {
    rootDir: run.rootDir,
    artifactId: item.id,
    artifactType: item.type,
    relPath: item.relPath,
    customTestPatterns: run.options.customTestPatterns,
    featureTagMap: run.options.featureTagMap,
    workspaceTestMatches: run.testMatches,
    evidence: run.evidence,
    enforceEvidence: run.options.enforceEvidence !== false,
  };
  const verCounts = evaluateArchitectureVerificationEntries(item.data.verification, evalCtx, itemViolations);
  const bndCounts = item.type === 'component'
    ? evaluateComponentBoundaries(item.data, item.id, item.relPath, run.getGraph, itemViolations)
    : { boundaryRulesChecked: 0, matchedSourceFiles: 0 };
  return { id: item.id, type: item.type, file: item.relPath, ...verCounts, ...bndCounts, status: itemViolations.length === 0 ? 'COMPLIANT' : 'FAILED', violations: itemViolations };
}

export function buildSharedRunContext(
  rootDir: string,
  parsedList: readonly ParsedDiscoveredArtifact[],
  options: ArchitectureVerificationOptions
): SharedRunContext {
  const { ids, hasExecutable } = collectExecutableIds(parsedList);
  const testMatches = hasExecutable ? scanWorkspaceTestsForArchitectureIds(rootDir, ids, options.customTestPatterns) : new Map<string, string[]>();
  const evidence = hasExecutable && options.enforceEvidence !== false ? verifyVerificationEvidenceWithTargets(rootDir, options.evidenceRelPath) : null;
  let cachedGraph: SyncCodeGraphBuildResult | null = null;
  return { rootDir, options, testMatches, evidence, getGraph: () => (cachedGraph ??= buildCodeGraphDocumentSync(rootDir)) };
}

export function verifyArchitectureCoverage(
  options: ArchitectureVerificationOptions = {}
): ArchitectureVerificationResult {
  const rootDir = options.rootDir || process.cwd();
  const artifacts: ArchitectureArtifactAuditItem[] = [];
  const parsedList: ParsedDiscoveredArtifact[] = [];
  for (const disc of discoverArchitectureArtifacts(rootDir)) {
    const outcome = parseSingleDiscoveredFile(rootDir, disc);
    if (outcome.failedItem) artifacts.push(outcome.failedItem);
    else if (outcome.parsed) parsedList.push(outcome.parsed);
  }
  const run = buildSharedRunContext(rootDir, parsedList, options);
  for (const item of parsedList) artifacts.push(evaluateParsedArtifactItem(item, run));
  const violations = artifacts.flatMap((a) => a.violations);
  const compliantArtifacts = artifacts.filter((a) => a.status === 'COMPLIANT').length;
  return { success: violations.length === 0, evaluatedArtifacts: artifacts.length, compliantArtifacts, failedArtifacts: artifacts.length - compliantArtifacts, artifacts, violations };
}
