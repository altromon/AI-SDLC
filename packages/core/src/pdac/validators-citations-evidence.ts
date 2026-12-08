/**
 * AI-SDLC: PDaC Citation, SDD Consumer Scope & Verification-Evidence Validators
 * Covers: PRODUCT042, PRODUCT060-067, PRODUCT080-081
 * Cites: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-04
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { PdacDiagnostic } from './diagnostics.js';
import { parseSafeYamlFrontmatter, parseSafeYamlObject } from './yaml-frontmatter.js';
import { contentDigestFile } from './digest.js';
import type { PdacSchemaRegistry } from './schema-registry.js';
import type { ParsedProductArtifact } from './validators-baseline.js';
import { isLegacySddChangeRel, readRatchetExemptions } from './v5-ratchet.js';

const DIGEST_RE = /^(?:sha256:)?[0-9a-f]{64}$/;
const EVIDENCE_ALLOWED_TARGET_KINDS = new Set(['functional-requirement', 'quality-requirement', 'constraint', 'structured-behaviour']);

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

export function indexCrossLayerTargets(rootDir: string, byId: Map<string, ParsedProductArtifact>): void {
  const dirs = ['security', 'privacy', 'architecture', path.join('specs', 'security'), path.join('specs', 'privacy'), path.join('specs', 'architecture')];
  for (const d of dirs) {
    for (const full of walkFilesByExt(path.join(rootDir, d), ['.md'])) {
      const relFile = path.relative(rootDir, full).replace(/\\/g, '/');
      const parsed = parseSafeYamlFrontmatter(fs.readFileSync(full, 'utf8'), relFile);
      const id = typeof parsed.data?.id === 'string' ? parsed.data.id : '';
      if (id && !byId.has(id)) {
        byId.set(id, { relFile, id, type: String(parsed.data?.type ?? ''), status: String(parsed.data?.status ?? 'active'), data: parsed.data ?? {}, body: parsed.body ?? '' });
      }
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
  const raw = fs.readFileSync(full, 'utf8');
  if (full.endsWith('.json')) {
    try { return JSON.parse(raw) as Record<string, unknown>; } catch { return null; }
  }
  const parsed = parseSafeYamlObject(raw, rel);
  return parsed.ok && parsed.data ? parsed.data : null;
}

export function checkEvidenceTargetAndTestId(
  rel: string,
  data: Record<string, unknown>,
  byId: Map<string, ParsedProductArtifact>,
  seenTestIds: Set<string>
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const extId = typeof data['external-test-id'] === 'string' ? data['external-test-id'] : '';
  if (extId) {
    if (seenTestIds.has(extId)) diags.push(diag('PRODUCT081', rel, `Duplicate external-test-id '${extId}'`, '/external-test-id'));
    seenTestIds.add(extId);
  }
  const target = byId.get(String(data.target ?? ''));
  if (target && !EVIDENCE_ALLOWED_TARGET_KINDS.has(target.type)) {
    diags.push(diag('PRODUCT081', rel, `Disallowed evidence target kind '${target.type}'`, '/target'));
  }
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
