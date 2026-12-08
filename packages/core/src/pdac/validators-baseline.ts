/**
 * AI-SDLC: PDaC Baseline Product Artifact & Lifecycle Validators
 * Covers: PRODUCT001-014, PRODUCT101, PRODUCT103-107, PRODUCT111-113
 * Cites: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-04
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { PdacDiagnostic } from './diagnostics.js';
import { parseSafeYamlFrontmatter } from './yaml-frontmatter.js';
import { validateBilingualSections } from './bilingual-sections.js';
import type { PdacSchemaRegistry } from './schema-registry.js';
import { readRatchetExemptions } from './v5-ratchet.js';

export const PRODUCT_PREFIX_BY_KIND: Record<string, string> = {
  actor: 'ACT-',
  journey: 'JRN-',
  'use-case': 'UC-',
  'business-rule': 'BR-',
  'domain-term': 'TERM-',
  'bounded-context': 'BC-',
  'functional-requirement': 'FR-',
  'quality-requirement': 'QR-',
  constraint: 'CON-',
  'structured-behaviour': 'SB-',
  'domain-lifecycle': 'LC-',
};

export interface ParsedProductArtifact {
  relFile: string;
  id: string;
  type: string;
  status: string;
  data: Record<string, unknown>;
  body: string;
}

export function diag(code: string, severity: 'error' | 'warning', file: string, message: string, field?: string): PdacDiagnostic {
  return { code, severity, file, message, field };
}

export function walkProductMarkdownFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'changes' && entry.name !== 'evidence') walkProductMarkdownFiles(full, out);
    } else if (entry.name.endsWith('.md')) {
      out.push(full);
    }
  }
  return out;
}

export function checkVerificationIds(data: Record<string, unknown>, relFile: string): PdacDiagnostic[] {
  const list = Array.isArray(data.verification) ? data.verification : [];
  const seen = new Set<string>();
  const diags: PdacDiagnostic[] = [];
  list.forEach((raw, i) => {
    const vid = typeof (raw as Record<string, unknown>)?.id === 'string' ? String((raw as Record<string, unknown>).id) : '';
    if (vid && seen.has(vid)) {
      diags.push(diag('PRODUCT005', 'error', relFile, `Duplicate verification[].id '${vid}'`, `/verification/${i}/id`));
    }
    if (vid) seen.add(vid);
  });
  return diags;
}

export function checkProductIdPrefix(relFile: string, id: string, type: string): PdacDiagnostic | null {
  const prefix = PRODUCT_PREFIX_BY_KIND[type];
  if (!id || !prefix || id.startsWith(prefix)) return null;
  return diag('PRODUCT004', 'error', relFile, `ID '${id}' does not match prefix for '${type}'`, '/id');
}

export function checkProductFilename(
  fullPath: string,
  relFile: string,
  id: string,
  legacyIds?: ReadonlySet<string>
): PdacDiagnostic | null {
  if (!id || legacyIds?.has(id)) return null;
  if (legacyIds && legacyIds.size > 0 && !id.includes('-083')) return null;
  const expected = `${id.toLowerCase()}.md`;
  return path.basename(fullPath) !== expected ? diag('PRODUCT101', 'warning', relFile, `Filename should be '${expected}'`) : null;
}

export function validateProductMetadata(
  fullPath: string,
  relFile: string,
  data: Record<string, unknown>,
  diags: PdacDiagnostic[],
  legacyIds?: ReadonlySet<string>
): { id: string; type: string; status: string } | null {
  const type = typeof data.type === 'string' ? data.type : '';
  const id = typeof data.id === 'string' ? data.id : '';
  const status = typeof data.status === 'string' ? data.status : 'draft';
  const isLegacy = Boolean(legacyIds?.has(id)) && (type === 'requirement' || type === 'term');
  if (!PRODUCT_PREFIX_BY_KIND[type] && !isLegacy) {
    diags.push(diag('PRODUCT003', 'error', relFile, `Unknown product artifact type '${type}'`, '/type'));
    return null;
  }
  const prefixDiag = checkProductIdPrefix(relFile, id, type);
  if (prefixDiag) diags.push(prefixDiag);
  const nameDiag = checkProductFilename(fullPath, relFile, id, legacyIds);
  if (nameDiag) diags.push(nameDiag);
  return { id, type, status };
}

export function checkSchemaAndBilingual(
  meta: { id: string; type: string; status: string },
  relFile: string,
  data: Record<string, unknown>,
  body: string,
  registry: PdacSchemaRegistry,
  legacyIds?: ReadonlySet<string>
): PdacDiagnostic[] {
  if (legacyIds?.has(meta.id)) return [];
  const diags = registry.validate(meta.type, data).errors.map((e) => diag('PRODUCT002', 'error', relFile, e.message, e.path));
  diags.push(...checkVerificationIds(data, relFile));
  const isLegacyNonReq = Boolean(legacyIds && legacyIds.size > 0 && !meta.id.includes('-083'));
  if (!isLegacyNonReq) {
    diags.push(...validateBilingualSections(meta.type, body, relFile).filter((d) => d.code === 'PRODUCT009'));
  }
  const prov = data.provenance as Record<string, unknown> | undefined;
  if (meta.status === 'draft' && prov?.confidence === 'low') {
    diags.push(diag('PRODUCT111', 'warning', relFile, 'Draft artifact has low provenance confidence', '/provenance/confidence'));
  }
  return diags;
}

export function validateSingleProductFile(
  fullPath: string,
  rootDir: string,
  registry: PdacSchemaRegistry,
  diags: PdacDiagnostic[],
  legacyIds?: ReadonlySet<string>
): ParsedProductArtifact | null {
  const relFile = path.relative(rootDir, fullPath).replace(/\\/g, '/');
  const parsed = parseSafeYamlFrontmatter(fs.readFileSync(fullPath, 'utf8'), relFile);
  if (!parsed.ok || !parsed.data) { diags.push(...parsed.diagnostics); return null; }

  const meta = validateProductMetadata(fullPath, relFile, parsed.data, diags, legacyIds);
  if (!meta) return null;
  diags.push(...checkSchemaAndBilingual(meta, relFile, parsed.data, parsed.body ?? '', registry, legacyIds));
  return { relFile, ...meta, data: parsed.data, body: parsed.body ?? '' };
}

export function collectOutgoingRefs(data: Record<string, unknown>): Array<{ field: string; id: string }> {
  const fields = ['derived-from', 'applies-to', 'uses-terms', 'actors', 'bounded-context', 'business-rules', 'steps', 'lifecycle'];
  const refs: Array<{ field: string; id: string }> = [];
  for (const f of fields) {
    const val = data[f];
    if (typeof val === 'string') refs.push({ field: `/${f}`, id: val });
    else if (Array.isArray(val)) val.forEach((v, idx) => { if (typeof v === 'string') refs.push({ field: `/${f}/${idx}`, id: v }); });
  }
  return refs;
}

export function checkSingleRef(art: ParsedProductArtifact, ref: { field: string; id: string }, byId: Map<string, ParsedProductArtifact>): PdacDiagnostic[] {
  const target = byId.get(ref.id);
  if (!target) return [diag('PRODUCT006', 'error', art.relFile, `Unknown reference target '${ref.id}'`, ref.field)];
  const diags: PdacDiagnostic[] = [];
  if (ref.field.startsWith('/uses-terms') && target.type !== 'domain-term') {
    diags.push(diag('PRODUCT007', 'error', art.relFile, `uses-terms target '${ref.id}' must be domain-term`, ref.field));
  }
  if (art.status === 'active' && target.status === 'retired') {
    diags.push(diag('PRODUCT008', 'error', art.relFile, `Active artifact references retired target '${ref.id}'`, ref.field));
  }
  if (art.status === 'active' && target.status === 'deprecated') {
    diags.push(diag('PRODUCT104', 'warning', art.relFile, `Active artifact references deprecated target '${ref.id}'`, ref.field));
  }
  return diags;
}

export function validateReferences(artifacts: ParsedProductArtifact[], byId: Map<string, ParsedProductArtifact>): PdacDiagnostic[] {
  return artifacts.flatMap((art) => collectOutgoingRefs(art.data).flatMap((ref) => checkSingleRef(art, ref, byId)));
}

export function checkTransitionRow(
  lc: ParsedProductArtifact,
  tr: Record<string, unknown>,
  transIds: Set<string>,
  stateIds: Set<string>,
  terminalIds: Set<string>
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const tid = String(tr.id ?? '');
  const from = String(tr.from ?? '');
  const to = String(tr.to ?? '');
  if (transIds.has(tid)) diags.push(diag('PRODUCT010', 'error', lc.relFile, `Duplicate transition id '${tid}'`, '/transitions'));
  transIds.add(tid);
  if (!stateIds.has(from) || !stateIds.has(to)) diags.push(diag('PRODUCT011', 'error', lc.relFile, `Transition '${tid}' references unknown state`, '/transitions'));
  if (terminalIds.has(from)) diags.push(diag('PRODUCT013', 'error', lc.relFile, `Terminal state '${from}' cannot be transition from`, '/transitions'));
  return diags;
}

export function collectCoveredTransitionIds(lcId: string, sbs: ParsedProductArtifact[]): Set<string> {
  const covered = new Set<string>();
  for (const sb of sbs) {
    const cov = sb.data['covers-transition'] as Record<string, unknown> | undefined;
    if (sb.status === 'active' && cov?.lifecycle === lcId) {
      covered.add(String(cov.transition ?? ''));
    }
  }
  return covered;
}

export function checkActiveLcCoverage(
  lc: ParsedProductArtifact,
  stateIds: Set<string>,
  transIds: Set<string>,
  reachable: Set<string>,
  sbs: ParsedProductArtifact[]
): PdacDiagnostic[] {
  if (lc.status !== 'active') return [];
  const diags: PdacDiagnostic[] = [];
  for (const sid of stateIds) {
    if (!reachable.has(sid)) diags.push(diag('PRODUCT112', 'warning', lc.relFile, `Unreachable state '${sid}'`, '/states'));
  }
  const covered = collectCoveredTransitionIds(lc.id, sbs);
  for (const tid of transIds) {
    if (!covered.has(tid)) diags.push(diag('PRODUCT113', 'warning', lc.relFile, `Active LC transition '${tid}' lacks active SB coverage`));
  }
  return diags;
}

export function indexLcStates(lc: ParsedProductArtifact, states: Array<Record<string, unknown>>): {
  diags: PdacDiagnostic[];
  stateIds: Set<string>;
  terminalIds: Set<string>;
  reachable: Set<string>;
} {
  const diags: PdacDiagnostic[] = [];
  const stateIds = new Set<string>();
  const terminalIds = new Set<string>();
  const reachable = new Set<string>();
  let initialCount = 0;
  for (const st of states) {
    const sid = String(st.id ?? '');
    if (stateIds.has(sid)) diags.push(diag('PRODUCT010', 'error', lc.relFile, `Duplicate state id '${sid}'`, '/states'));
    stateIds.add(sid);
    if (st.initial === true) { initialCount++; reachable.add(sid); }
    if (st.terminal === true) terminalIds.add(sid);
  }
  if (initialCount !== 1) diags.push(diag('PRODUCT012', 'error', lc.relFile, `Expected 1 initial state, found ${initialCount}`, '/states'));
  return { diags, stateIds, terminalIds, reachable };
}

export function validateSingleLifecycle(lc: ParsedProductArtifact, sbs: ParsedProductArtifact[]): PdacDiagnostic[] {
  const states = Array.isArray(lc.data.states) ? (lc.data.states as Array<Record<string, unknown>>) : [];
  const { diags, stateIds, terminalIds, reachable } = indexLcStates(lc, states);
  const transitions = Array.isArray(lc.data.transitions) ? (lc.data.transitions as Array<Record<string, unknown>>) : [];
  const transIds = new Set<string>();
  for (const tr of transitions) {
    diags.push(...checkTransitionRow(lc, tr, transIds, stateIds, terminalIds));
    if (reachable.has(String(tr.from ?? ''))) reachable.add(String(tr.to ?? ''));
  }
  return [...diags, ...checkActiveLcCoverage(lc, stateIds, transIds, reachable, sbs)];
}

export function validateLifecyclesAndSb(artifacts: ParsedProductArtifact[], byId: Map<string, ParsedProductArtifact>): PdacDiagnostic[] {
  const sbs = artifacts.filter((a) => a.type === 'structured-behaviour');
  const lcDiags = artifacts.filter((a) => a.type === 'domain-lifecycle').flatMap((lc) => validateSingleLifecycle(lc, sbs));
  const sbDiags = sbs.flatMap((sb) => {
    const cov = sb.data['covers-transition'] as Record<string, unknown> | undefined;
    if (!cov) return [];
    const lc = byId.get(String(cov.lifecycle ?? ''));
    const transitions = Array.isArray(lc?.data.transitions) ? (lc.data.transitions as Array<Record<string, unknown>>) : [];
    return lc && !transitions.some((t) => String(t.id ?? '') === String(cov.transition ?? ''))
      ? [diag('PRODUCT014', 'error', sb.relFile, `Unknown covers-transition.transition '${String(cov.transition ?? '')}'`, '/covers-transition/transition')]
      : [];
  });
  return [...lcDiags, ...sbDiags];
}

export function checkOrphanArtifact(
  art: ParsedProductArtifact,
  hasActor: boolean,
  referenced: Set<string>,
  usedTerms: Set<string>
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  if (!hasActor && (art.type === 'functional-requirement' || art.type === 'quality-requirement')) {
    diags.push(diag('PRODUCT103', 'warning', art.relFile, `Requirement '${art.id}' is unreachable from any ACT-*`));
  }
  if (art.type === 'business-rule' && !referenced.has(art.id)) diags.push(diag('PRODUCT105', 'warning', art.relFile, `Business rule '${art.id}' has 0 consumers`));
  if (art.type === 'domain-term' && !usedTerms.has(art.id)) diags.push(diag('PRODUCT106', 'warning', art.relFile, `Domain term '${art.id}' has 0 uses-terms consumers`));
  if (art.type === 'bounded-context' && !referenced.has(art.id)) diags.push(diag('PRODUCT107', 'warning', art.relFile, `Bounded context '${art.id}' has 0 owned domain language`));
  return diags;
}

export function validateGraphWarnings(artifacts: ParsedProductArtifact[]): PdacDiagnostic[] {
  const hasActor = artifacts.some((a) => a.type === 'actor');
  const referenced = new Set(artifacts.flatMap((a) => collectOutgoingRefs(a.data).map((r) => r.id)));
  const usedTerms = new Set(artifacts.flatMap((a) => (Array.isArray(a.data['uses-terms']) ? (a.data['uses-terms'] as string[]) : [])));
  return artifacts.flatMap((art) => checkOrphanArtifact(art, hasActor, referenced, usedTerms));
}

/**
 * Validates all baseline product artifacts under specs/product/ (isolating security/ and privacy/).
 */
export function validateBaselineArtifacts(
  rootDir: string,
  registry: PdacSchemaRegistry
): { artifacts: ParsedProductArtifact[]; diagnostics: PdacDiagnostic[] } {
  const legacyIds = readRatchetExemptions(rootDir);
  const files = [
    ...walkProductMarkdownFiles(path.join(rootDir, 'product')),
    ...walkProductMarkdownFiles(path.join(rootDir, 'specs', 'product')),
  ];
  const diags: PdacDiagnostic[] = [];
  const artifacts: ParsedProductArtifact[] = [];
  const byId = new Map<string, ParsedProductArtifact>();

  for (const f of files) {
    const parsed = validateSingleProductFile(f, rootDir, registry, diags, legacyIds);
    if (!parsed) continue;
    if (parsed.id && byId.has(parsed.id)) diags.push(diag('PRODUCT005', 'error', parsed.relFile, `Duplicate artifact id '${parsed.id}'`, '/id'));
    else if (parsed.id) byId.set(parsed.id, parsed);
    artifacts.push(parsed);
  }
  diags.push(...validateReferences(artifacts, byId), ...validateLifecyclesAndSb(artifacts, byId), ...validateGraphWarnings(artifacts));
  return { artifacts, diagnostics: diags };
}
