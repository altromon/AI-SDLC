/**
 * AI-SDLC: PDaC Citation, SDD Consumer Scope & Verification-Evidence Validators
 * Covers: PRODUCT042, PRODUCT060-067, PRODUCT080-081
 * Cites: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-04
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { PdacDiagnostic } from './diagnostics.js';
import { parseSafeYamlFrontmatter, parseSafeYamlObject } from './yaml-frontmatter.js';
import { contentDigestFile } from './digest.js';
import { createPdacSchemaRegistry, type PdacSchemaRegistry } from './schema-registry.js';
import { validateBaselineArtifacts, type ParsedProductArtifact } from './validators-baseline.js';
import { isLegacySddChangeRel, readRatchetExemptions } from './v5-ratchet.js';
import { assertConfinedOutputPath } from '../verifiers/gherkin-compiler.js';
import { resolveCurrentGitCommit } from '../verifiers/bdd-runner.js';

const DIGEST_RE = /^(?:sha256:)?[0-9a-f]{64}$/;
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
const PROTO_POLLUTION_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
export const EVIDENCE_ALLOWED_TARGET_KINDS = new Set([
  'functional-requirement',
  'quality-requirement',
  'constraint',
  'structured-behaviour',
  'domain-lifecycle',
  'security-requirement',
  'privacy-requirement',
  // Architecture v7 canonical + alias kinds (15 total)
  'architecture-introduction',
  'architecture-constraints',
  'context-and-scope',
  'solution-strategy',
  'building-blocks-level-1',
  'level-1-whitebox',
  'component',
  'runtime-view',
  'deployment-view',
  'cross-cutting-concepts',
  'architecture-decision-record',
  'quality-requirements',
  'risks-and-technical-debt',
  'architecture-glossary',
  'glossary',
]);

export function diag(code: string, file: string, message: string, field?: string): PdacDiagnostic {
  return { code, severity: 'error', file, message, field };
}

export function walkFilesByExt(dir: string, exts: string[], out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFilesByExt(full, exts, out);
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

export function checkCitationAnchor(rel: string, c: Record<string, unknown>, idx: number, target: ParsedProductArtifact): PdacDiagnostic[] {
  if (typeof c.anchor !== 'string') return [];
  const found = target.body.includes(c.anchor) || JSON.stringify(target.data).includes(c.anchor);
  return found ? [] : [diag('PRODUCT063', rel, `Citation anchor '${c.anchor}' not found`, `/citations/${idx}/anchor`)];
}

export function checkCitationDigest(
  rel: string,
  targetId: string,
  digest: string,
  idx: number,
  targetFullPath: string
): PdacDiagnostic[] {
  const rawDigest = contentDigestFile(targetFullPath);
  const normExpected = digest.startsWith('sha256:') ? digest : `sha256:${digest}`;
  return normExpected !== rawDigest
    ? [diag('PRODUCT061', rel, `Stale citation digest for '${targetId}'`, `/citations/${idx}/digest`)]
    : [];
}

export function isExemptLegacyCitation(rel: string, rootDir: string, legacyIds?: ReadonlySet<string>): boolean {
  const effective = legacyIds ?? readRatchetExemptions(rootDir);
  return isLegacySddChangeRel(rel, effective) && rel.startsWith('specs/changes/active/chg-009-runtime-observability/');
}

export function checkSingleCitation(
  rel: string,
  c: Record<string, unknown>,
  idx: number,
  byId: Map<string, ParsedProductArtifact>,
  rootDir: string,
  legacyIds?: ReadonlySet<string>
): PdacDiagnostic[] {
  if (isExemptLegacyCitation(rel, rootDir, legacyIds)) return [];
  const diags: PdacDiagnostic[] = [];
  const targetId = String(c.id ?? '');
  const digest = String(c.digest ?? '');
  const validDigest = DIGEST_RE.test(digest);
  if (!validDigest) diags.push(diag('PRODUCT042', rel, `Malformed citation digest '${digest}'`, `/citations/${idx}/digest`));

  const target = byId.get(targetId);
  if (!target) return [...diags, diag('PRODUCT060', rel, `Unresolved citation target '${targetId}'`, `/citations/${idx}/id`)];
  if (validDigest) diags.push(...checkCitationDigest(rel, targetId, digest, idx, path.join(rootDir, target.relFile)));
  return [...diags, ...checkCitationAnchor(rel, c, idx, target)];
}

export function checkSddScope(
  rel: string,
  data: Record<string, unknown>,
  citationsCount: number,
  legacyIds?: ReadonlySet<string>
): PdacDiagnostic[] {
  const scope = data['pdac-scope'];
  if (!scope) {
    return legacyIds && isLegacySddChangeRel(rel, legacyIds)
      ? []
      : [diag('PRODUCT064', rel, 'SDD consumer document missing pdac-scope', '/pdac-scope')];
  }
  if (scope === 'cited' && citationsCount === 0) return [diag('PRODUCT065', rel, 'pdac-scope: cited requires citations', '/citations')];
  const emptyReason = !String(data['pdac-scope-reason'] ?? '').trim();
  if (scope === 'none' && (emptyReason || citationsCount > 0)) return [diag('PRODUCT066', rel, 'Invalid pdac-scope: none', '/pdac-scope')];
  return [];
}

export function checkSingleSddConsumer(
  full: string,
  rootDir: string,
  byId: Map<string, ParsedProductArtifact>,
  legacyIds?: ReadonlySet<string>
): PdacDiagnostic[] {
  const rel = path.relative(rootDir, full).replace(/\\/g, '/');
  const content = fs.readFileSync(full, 'utf8');
  const parsed = parseSafeYamlFrontmatter(content, rel);
  if (!parsed.ok || !parsed.data) return [];

  const citations = Array.isArray(parsed.data.citations) ? (parsed.data.citations as Array<Record<string, unknown>>) : [];
  const diags = checkSddScope(rel, parsed.data, citations.length, legacyIds);
  if (citations.length > 0 && fs.existsSync(full.replace(/\.md$/, '.citations.yaml'))) {
    diags.push(diag('PRODUCT067', rel, 'Dual citation carrier (frontmatter and sidecar)'));
  }
  if (content.includes('<!-- pdac:projection:tampered -->')) diags.push(diag('PRODUCT062', rel, 'Tampered embedded projection'));
  citations.forEach((c, i) => diags.push(...checkSingleCitation(rel, c, i, byId, rootDir, legacyIds)));
  return diags;
}

export function normalizeDriveForConfinement(p: string): string {
  const norm = path.resolve(p).replace(/\\/g, '/');
  return /^[A-Z]:\//.test(norm) ? norm[0].toLowerCase() + norm.slice(1) : norm;
}

export function isConfinedCrossLayerFile(rootDir: string, realRootPrefix: string, full: string): boolean {
  try {
    const rel = path.relative(rootDir, full).replace(/\\/g, '/');
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
    let cursor = path.resolve(rootDir);
    for (const seg of rel.split('/').filter(Boolean)) {
      cursor = path.join(cursor, seg);
      if (fs.lstatSync(cursor).isSymbolicLink()) return false;
    }
    const real = normalizeDriveForConfinement(fs.realpathSync(full));
    if (!real.startsWith(realRootPrefix)) return false;
    return !real.slice(realRootPrefix.length).split('/').includes('.git');
  } catch {
    return false;
  }
}

export function indexSingleCrossLayerFile(
  rootDir: string,
  realRootPrefix: string,
  full: string,
  byId: Map<string, ParsedProductArtifact>
): void {
  if (!isConfinedCrossLayerFile(rootDir, realRootPrefix, full)) return;
  const relFile = path.relative(rootDir, full).replace(/\\/g, '/');
  const parsed = parseSafeYamlFrontmatter(fs.readFileSync(full, 'utf8'), relFile);
  const id = typeof parsed.data?.id === 'string' ? parsed.data.id : '';
  if (!id || byId.has(id)) return;
  byId.set(id, {
    relFile,
    id,
    type: String(parsed.data?.type ?? ''),
    status: String(parsed.data?.status ?? 'active'),
    data: parsed.data ?? {},
    body: parsed.body ?? '',
  });
}

const CROSS_LAYER_DIRS = [
  'security',
  'privacy',
  'architecture',
  path.join('docs', 'architecture'),
  path.join('specs', 'security'),
  path.join('specs', 'privacy'),
  path.join('specs', 'architecture'),
];

export function indexCrossLayerTargets(rootDir: string, byId: Map<string, ParsedProductArtifact>): void {
  let realRootPrefix: string;
  try {
    const realRoot = normalizeDriveForConfinement(fs.realpathSync(rootDir));
    realRootPrefix = realRoot.endsWith('/') ? realRoot : `${realRoot}/`;
  } catch {
    return;
  }
  for (const d of CROSS_LAYER_DIRS) {
    for (const full of walkFilesByExt(path.join(rootDir, d), ['.md'])) {
      indexSingleCrossLayerFile(rootDir, realRootPrefix, full, byId);
    }
  }
}

export function validateSddConsumers(rootDir: string, byId: Map<string, ParsedProductArtifact>, diags: PdacDiagnostic[]): void {
  const legacyIds = readRatchetExemptions(rootDir);
  indexCrossLayerTargets(rootDir, byId);
  const sddDir = path.join(rootDir, 'specs', 'changes');
  for (const full of walkFilesByExt(sddDir, ['.md'])) diags.push(...checkSingleSddConsumer(full, rootDir, byId, legacyIds));
  for (const sidecar of walkFilesByExt(sddDir, ['.citations.yaml'])) {
    if (!fs.existsSync(sidecar.replace(/\.citations\.yaml$/, '.md'))) {
      diags.push(diag('PRODUCT067', path.relative(rootDir, sidecar).replace(/\\/g, '/'), 'Orphan citation sidecar'));
    }
  }
}

export function parseEvidenceFile(full: string, rel: string): Record<string, unknown> | null {
  if (full.endsWith('.json')) {
    return parseBoundedEvidenceJson(full, rel).data ?? null;
  }
  const raw = fs.readFileSync(full, 'utf8');
  const parsed = parseSafeYamlObject(raw, rel);
  return parsed.ok && parsed.data && !hasPrototypePollutionKey(parsed.data) ? parsed.data : null;
}

export function checkEvidenceCitationTargetKind(
  rel: string,
  idx: number,
  cIdx: number,
  targetId: string,
  byId: Map<string, ParsedProductArtifact>
): PdacDiagnostic[] {
  const target = byId.get(targetId);
  if (target && !EVIDENCE_ALLOWED_TARGET_KINDS.has(target.type)) {
    return [diag('PRODUCT081', rel, `Disallowed evidence target kind '${target.type}'`, `/results/${idx}/citations/${cIdx}/id`)];
  }
  return [];
}

export function checkSingleEvidenceEntryTarget(
  rel: string,
  entry: Record<string, unknown>,
  idx: number,
  byId: Map<string, ParsedProductArtifact>,
  seenTestIds: Set<string>
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const testId = typeof entry['test-id'] === 'string' ? entry['test-id'] : '';
  if (testId) {
    if (seenTestIds.has(testId)) {
      diags.push(diag('PRODUCT081', rel, `Duplicate test-id '${testId}'`, `/results/${idx}/test-id`));
    }
    seenTestIds.add(testId);
  }
  const citations = Array.isArray(entry.citations) ? (entry.citations as Array<Record<string, unknown>>) : [];
  citations.forEach((cit, cIdx) => {
    diags.push(...checkEvidenceCitationTargetKind(rel, idx, cIdx, String(cit?.id ?? ''), byId));
  });
  return diags;
}

export function checkLegacyEvidenceTargetAndTestId(
  rel: string,
  data: Record<string, unknown>,
  byId: Map<string, ParsedProductArtifact>,
  seenTestIds: Set<string>
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const legacyTestId = typeof data['external-test-id'] === 'string' ? data['external-test-id'] : '';
  if (legacyTestId) {
    if (seenTestIds.has(legacyTestId)) {
      diags.push(diag('PRODUCT081', rel, `Duplicate external-test-id '${legacyTestId}'`, '/external-test-id'));
    }
    seenTestIds.add(legacyTestId);
  }
  const legacyTargetId = typeof data.target === 'string' ? data.target : '';
  if (legacyTargetId) {
    const target = byId.get(legacyTargetId);
    if (target && !EVIDENCE_ALLOWED_TARGET_KINDS.has(target.type)) {
      diags.push(diag('PRODUCT081', rel, `Disallowed evidence target kind '${target.type}'`, '/target'));
    }
  }
  return diags;
}

export function checkEvidenceTargetAndTestId(
  rel: string,
  data: Record<string, unknown>,
  byId: Map<string, ParsedProductArtifact>,
  seenTestIds: Set<string>
): PdacDiagnostic[] {
  const results = Array.isArray(data.results) ? (data.results as Array<Record<string, unknown>>) : [];
  const diags: PdacDiagnostic[] = checkLegacyEvidenceTargetAndTestId(rel, data, byId, seenTestIds);
  results.forEach((entry, idx) => {
    if (entry && typeof entry === 'object') {
      diags.push(...checkSingleEvidenceEntryTarget(rel, entry, idx, byId, seenTestIds));
    }
  });
  return diags;
}

export function checkSingleEvidence(
  full: string,
  rootDir: string,
  registry: PdacSchemaRegistry,
  byId: Map<string, ParsedProductArtifact>,
  seenTestIds: Set<string>
): PdacDiagnostic[] {
  const rel = path.relative(rootDir, full).replace(/\\/g, '/');
  const data = parseEvidenceFile(full, rel);
  if (!data) return [diag('PRODUCT080', rel, 'Malformed verification-evidence')];
  const schemaDiags = registry.validate('verification-evidence', data).errors.map((e) => diag('PRODUCT080', rel, e.message, e.path));
  return [...schemaDiags, ...checkEvidenceTargetAndTestId(rel, data, byId, seenTestIds)];
}

export function validateVerificationEvidence(
  rootDir: string,
  registry: PdacSchemaRegistry,
  byId: Map<string, ParsedProductArtifact>,
  diags: PdacDiagnostic[]
): void {
  const seenTestIds = new Set<string>();
  for (const full of walkFilesByExt(path.join(rootDir, 'specs', 'product', 'evidence'), ['.yaml', '.yml', '.json'])) {
    diags.push(...checkSingleEvidence(full, rootDir, registry, byId, seenTestIds));
  }
}

/**
 * Validates PDaC citations, SDD consumer scopes, and verification-evidence records.
 */
export function validateCitationsAndEvidence(
  rootDir: string,
  registry: PdacSchemaRegistry,
  baselineArtifacts: ParsedProductArtifact[]
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const byId = new Map(baselineArtifacts.map((a) => [a.id, a]));
  validateSddConsumers(rootDir, byId, diags);
  validateVerificationEvidence(rootDir, registry, byId, diags);
  return diags;
}

export function hasPrototypePollutionKey(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some((item) => hasPrototypePollutionKey(item));
  const rec = value as Record<string, unknown>;
  for (const key of Object.keys(rec)) {
    if (PROTO_POLLUTION_KEYS.has(key) || hasPrototypePollutionKey(rec[key])) return true;
  }
  return false;
}

export function parseBoundedEvidenceJson(
  confinedPath: string,
  rel: string
): { data?: Record<string, unknown>; diagnostics: PdacDiagnostic[] } {
  if (fs.statSync(confinedPath).size > MAX_EVIDENCE_BYTES) {
    return { diagnostics: [diag('PRODUCT080', rel, 'Verification evidence exceeds 5 MiB size limit', '/')] };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(confinedPath, 'utf8'));
  } catch {
    return { diagnostics: [diag('PRODUCT080', rel, 'Malformed JSON in verification-evidence', '/')] };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || hasPrototypePollutionKey(parsed)) {
    return { diagnostics: [diag('PRODUCT080', rel, 'Invalid or unsafe JSON structure in verification-evidence', '/')] };
  }
  return { data: parsed as Record<string, unknown>, diagnostics: [] };
}

export interface EvidenceTargetBuckets {
  passedSbIds: Set<string>;
  passedTargetIds: Set<string>;
  passedCheckAnchors: Map<string, Set<string>>;
}

export function recordPassedCitationTarget(
  cit: Record<string, unknown>,
  target: ParsedProductArtifact,
  buckets: EvidenceTargetBuckets
): void {
  const id = target.id;
  if (target.type === 'structured-behaviour') buckets.passedSbIds.add(id);
  const anchor = typeof cit.anchor === 'string' ? cit.anchor.trim() : '';
  if (anchor.length > 0) {
    const existing = buckets.passedCheckAnchors.get(id) ?? new Set<string>();
    existing.add(anchor);
    buckets.passedCheckAnchors.set(id, existing);
    return;
  }
  buckets.passedTargetIds.add(id);
}

export function recordPassedOutcome(
  cit: Record<string, unknown>,
  target: ParsedProductArtifact,
  passedSbIds: Set<string>,
  buckets?: EvidenceTargetBuckets
): void {
  if (buckets) recordPassedCitationTarget(cit, target, buckets);
  else if (target.type === 'structured-behaviour') passedSbIds.add(target.id);
}

export function checkSingleCitationFreshness(
  rootDir: string,
  rel: string,
  idx: number,
  cIdx: number,
  cit: Record<string, unknown>,
  outcome: string,
  byId: Map<string, ParsedProductArtifact>,
  passedSbIds: Set<string>,
  buckets?: EvidenceTargetBuckets
): PdacDiagnostic[] {
  const id = String(cit?.id ?? '');
  const target = byId.get(id);
  if (!target) return [diag('AISDLC006', rel, `Unresolvable evidence citation '${id}'`, `/results/${idx}/citations/${cIdx}/id`)];
  const live = contentDigestFile(path.join(rootDir, target.relFile));
  if (String(cit?.digest ?? '') !== live) {
    return [diag('AISDLC006', rel, `Stale evidence citation digest for '${id}'`, `/results/${idx}/citations/${cIdx}/digest`)];
  }
  if (outcome === 'passed') recordPassedOutcome(cit, target, passedSbIds, buckets);
  return [];
}

export function checkEvidenceEntryFreshness(
  rootDir: string,
  rel: string,
  entry: Record<string, unknown>,
  idx: number,
  byId: Map<string, ParsedProductArtifact>,
  passedSbIds: Set<string>,
  buckets?: EvidenceTargetBuckets
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const outcome = String(entry.outcome ?? '');
  if (outcome !== 'passed') {
    diags.push(diag('AISDLC006', rel, `Non-passed verification outcome '${outcome}' for '${String(entry['test-id'] ?? '')}'`, `/results/${idx}/outcome`));
  }
  const citations = Array.isArray(entry.citations) ? (entry.citations as Array<Record<string, unknown>>) : [];
  citations.forEach((cit, cIdx) => {
    diags.push(...checkSingleCitationFreshness(rootDir, rel, idx, cIdx, cit, outcome, byId, passedSbIds, buckets));
  });
  return diags;
}

export function checkActiveSbCompleteness(
  rootDir: string,
  byId: Map<string, ParsedProductArtifact>,
  passedSbIds: Set<string>
): PdacDiagnostic[] {
  const legacyIds = readRatchetExemptions(rootDir);
  const diags: PdacDiagnostic[] = [];
  for (const artifact of byId.values()) {
    if (artifact.type === 'structured-behaviour' && artifact.status === 'active' && !legacyIds.has(artifact.id) && !passedSbIds.has(artifact.id)) {
      diags.push(diag('AISDLC006', artifact.relFile, `Active structured-behaviour '${artifact.id}' lacks a passing verification-evidence citation`));
    }
  }
  return diags;
}

/**
 * Verifies `reports/verification-evidence.json` for confinement, schema (PRODUCT080),
 * target/test-id integrity (PRODUCT081), Git HEAD revision, digest freshness, and SB-* completeness (AISDLC006).
 */
export function isEvidenceOnlyFollowupCommit(rootDir: string, evidenceRelPath: string, revision: string): boolean {
  if (!revision) return false;
  const headSha = resolveCurrentGitCommit(rootDir);
  if (!headSha || revision === headSha) return true;
  try {
    const parentSha = execFileSync('git', ['rev-parse', 'HEAD^'], { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (parentSha !== revision) return false;
    const diffOut = execFileSync('git', ['diff', '--name-only', 'HEAD^', 'HEAD'], { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const changed = diffOut.split(/\r?\n/).map((f) => f.trim().replace(/\\/g, '/')).filter(Boolean);
    const normEvidence = evidenceRelPath.replace(/\\/g, '/');
    return changed.length > 0 && changed.every((f) => f === normEvidence || f.endsWith('/reports/verification-evidence.json'));
  } catch {
    return false;
  }
}

export function checkEvidenceResultsAndCompleteness(
  rootDir: string,
  rel: string,
  data: Record<string, unknown>,
  byId: Map<string, ParsedProductArtifact>
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const passedSbIds = new Set<string>();
  const results = Array.isArray(data.results) ? (data.results as Array<Record<string, unknown>>) : [];
  results.forEach((entry, idx) => diags.push(...checkEvidenceEntryFreshness(rootDir, rel, entry, idx, byId, passedSbIds)));
  diags.push(...checkActiveSbCompleteness(rootDir, byId, passedSbIds));
  return diags;
}

export function loadValidatedEvidenceJson(
  rootDir: string,
  evidenceRelPath: string,
  rel: string,
  registry: PdacSchemaRegistry
): { data?: Record<string, unknown>; diagnostics: PdacDiagnostic[] } {
  let confinedPath: string;
  try {
    confinedPath = assertConfinedOutputPath(rootDir, evidenceRelPath);
  } catch (err: unknown) {
    return { diagnostics: [diag('AISDLC006', rel, err instanceof Error ? err.message : String(err))] };
  }
  if (!fs.existsSync(confinedPath)) {
    return { diagnostics: [diag('AISDLC006', rel, 'Missing verification-evidence.json')] };
  }
  const parsed = parseBoundedEvidenceJson(confinedPath, rel);
  if (!parsed.data) return { diagnostics: parsed.diagnostics };
  const schemaRes = registry.validate('verification-evidence', parsed.data);
  if (!schemaRes.valid) {
    return { diagnostics: schemaRes.errors.map((e) => diag('PRODUCT080', rel, e.message, e.path)) };
  }
  return { data: parsed.data, diagnostics: [] };
}

export interface VerificationEvidenceTargetsResult {
  diagnostics: PdacDiagnostic[];
  passedTargetIds: ReadonlySet<string>;
  passedCheckAnchors: ReadonlyMap<string, ReadonlySet<string>>;
}

export function createEmptyTargets(): {
  passedTargetIds: Set<string>;
  passedCheckAnchors: Map<string, Set<string>>;
} {
  return { passedTargetIds: new Set<string>(), passedCheckAnchors: new Map<string, Set<string>>() };
}

export function collectEvidenceBuckets(
  rootDir: string,
  rel: string,
  data: Record<string, unknown>,
  byId: Map<string, ParsedProductArtifact>
): { diags: PdacDiagnostic[]; buckets: EvidenceTargetBuckets } {
  const buckets: EvidenceTargetBuckets = { passedSbIds: new Set<string>(), ...createEmptyTargets() };
  const diags: PdacDiagnostic[] = [];
  const results = Array.isArray(data.results) ? (data.results as Array<Record<string, unknown>>) : [];
  results.forEach((entry, idx) => diags.push(...checkEvidenceEntryFreshness(rootDir, rel, entry, idx, byId, buckets.passedSbIds, buckets)));
  diags.push(...checkActiveSbCompleteness(rootDir, byId, buckets.passedSbIds));
  return { diags, buckets };
}

export function verifyVerificationEvidenceWithTargets(
  rootDir: string,
  evidenceRelPath = 'reports/verification-evidence.json'
): VerificationEvidenceTargetsResult {
  const rel = (path.isAbsolute(evidenceRelPath) ? path.relative(rootDir, evidenceRelPath) : evidenceRelPath).replace(/\\/g, '/');
  const registry = createPdacSchemaRegistry(rootDir);
  const loaded = loadValidatedEvidenceJson(rootDir, evidenceRelPath, rel, registry);
  if (!loaded.data) return { diagnostics: loaded.diagnostics, ...createEmptyTargets() };

  const byId = new Map(validateBaselineArtifacts(rootDir, registry).artifacts.map((a) => [a.id, a]));
  indexCrossLayerTargets(rootDir, byId);
  const diags = checkEvidenceTargetAndTestId(rel, loaded.data, byId, new Set<string>());
  const revisionValid = isEvidenceOnlyFollowupCommit(rootDir, rel, String(loaded.data.revision || ''));
  if (!revisionValid) {
    diags.push(diag('AISDLC006', rel, 'Verification evidence revision does not match current Git HEAD', '/revision'));
  }

  const collected = collectEvidenceBuckets(rootDir, rel, loaded.data, byId);
  diags.push(...collected.diags);
  if (!revisionValid) return { diagnostics: diags, ...createEmptyTargets() };
  return { diagnostics: diags, passedTargetIds: collected.buckets.passedTargetIds, passedCheckAnchors: collected.buckets.passedCheckAnchors };
}

export function verifyVerificationEvidenceFile(
  rootDir: string,
  evidenceRelPath = 'reports/verification-evidence.json'
): PdacDiagnostic[] {
  return verifyVerificationEvidenceWithTargets(rootDir, evidenceRelPath).diagnostics;
}
