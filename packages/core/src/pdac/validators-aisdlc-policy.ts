/**
 * AI-SDLC: Policy Validators AISDLC001-004, AISDLC008
 * Cites: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS, TSK-083-05
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { PdacDiagnostic } from './diagnostics.js';
import { parseSafeYamlFrontmatter } from './yaml-frontmatter.js';
import { validateBilingualSections } from './bilingual-sections.js';
import { readRatchetExemptions } from './v5-ratchet.js';

const SB_LEADING_KW_RE = /^(?:GIVEN|WHEN|THEN|AND|DADO|CUANDO|ENTONCES|Y|PERO)\b/i;
const STATE_POLARITY_RE = /\[([A-Z0-9_-]+)\s*->\s*(NOMINAL|FAIL)\]/g;
const PRE_MARKER_RE = /\[(PRE-\d+)\]/g;
const FAIL_MARKER_RE = /\[(FAIL-\d+)\s*->\s*([^\]]+)\]/g;
const COVERS_MARKER_RE = /\[COVERS:\s*([^\]]+)\]/g;

export interface PolicyDoc {
  relFile: string;
  id: string;
  type: string;
  data: Record<string, unknown>;
  body: string;
}

export function diag(code: string, file: string, message: string, field?: string): PdacDiagnostic {
  return { code, severity: 'error', file, message, field };
}

export function walkMd(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkMd(full, out);
    else if (e.name.endsWith('.md')) out.push(full);
  }
  return out;
}

export function validateSbKeywords(doc: PolicyDoc): PdacDiagnostic[] {
  if (doc.type !== 'structured-behaviour') return [];
  const diags: PdacDiagnostic[] = [];
  for (const key of ['given', 'when', 'then']) {
    const arr = Array.isArray(doc.data[key]) ? doc.data[key] : [];
    arr.forEach((item, i) => {
      if (typeof item === 'string' && SB_LEADING_KW_RE.test(item.trim())) {
        diags.push(diag('AISDLC001', doc.relFile, `SB clause in '${key}' must not start with Gherkin keyword`, `/${key}/${i}`));
      }
    });
  }
  return diags;
}

export function checkStateCounts(doc: PolicyDoc, states: Array<Record<string, unknown>>, terminalIds: Set<string>): PdacDiagnostic[] {
  const initialCount = states.filter((s) => s.initial === true).length;
  const intermediateCount = states.filter((s) => s.initial !== true && s.terminal !== true).length;
  if (initialCount === 1 && intermediateCount >= 1 && terminalIds.size >= 1) return [];
  return [diag('AISDLC002', doc.relFile, 'LC-* requires 1 initial, >=1 intermediate, and >=1 terminal state', '/states')];
}

export function checkLifecyclePolarity(doc: PolicyDoc, states: Array<Record<string, unknown>>): PdacDiagnostic[] {
  const terminalIds = new Set(states.filter((s) => s.terminal === true).map((s) => String(s.id ?? '')));
  const diags = checkStateCounts(doc, states, terminalIds);
  const polarities = new Map<string, Set<string>>();

  for (const m of doc.body.matchAll(STATE_POLARITY_RE)) {
    const [, stId, pol] = m;
    if (!terminalIds.has(stId)) diags.push(diag('AISDLC002', doc.relFile, `Polarity marker on non-terminal state '${stId}'`));
    const set = polarities.get(stId) ?? new Set<string>();
    set.add(pol);
    polarities.set(stId, set);
  }
  for (const [stId, set] of polarities) {
    if (set.size !== 1) diags.push(diag('AISDLC002', doc.relFile, `Terminal state '${stId}' must have single polarity`));
  }
  return diags;
}

export function buildReverseAdjacency(transitions: Array<Record<string, unknown>>): Map<string, string[]> {
  const revAdj = new Map<string, string[]>();
  for (const tr of transitions) {
    const to = String(tr.to ?? '');
    const list = revAdj.get(to) ?? [];
    const sources = Array.isArray(tr.from) ? tr.from : [tr.from ?? ''];
    for (const src of sources) {
      const s = String(src ?? '');
      if (s) list.push(s);
    }
    revAdj.set(to, list);
  }
  return revAdj;
}

export function computeTerminalReachable(states: Array<Record<string, unknown>>, revAdj: Map<string, string[]>): Set<string> {
  const queue = states.filter((s) => s.terminal === true).map((s) => String(s.id ?? ''));
  const reached = new Set<string>(queue);
  while (queue.length > 0) {
    const curr = queue.shift() as string;
    for (const prev of revAdj.get(curr) ?? []) {
      if (!reached.has(prev)) {
        reached.add(prev);
        queue.push(prev);
      }
    }
  }
  return reached;
}

export function checkLifecycleDeadlocks(doc: PolicyDoc, states: Array<Record<string, unknown>>): PdacDiagnostic[] {
  const transitions = Array.isArray(doc.data.transitions) ? (doc.data.transitions as Array<Record<string, unknown>>) : [];
  const reached = computeTerminalReachable(states, buildReverseAdjacency(transitions));
  return states
    .filter((st) => st.terminal !== true && !reached.has(String(st.id ?? '')))
    .map((st) => diag('AISDLC003', doc.relFile, `Non-terminal state '${String(st.id ?? '')}' cannot reach terminal state`));
}

export function collectCoveredTokensByUc(docs: PolicyDoc[]): Map<string, Set<string>> {
  const byUc = new Map<string, Set<string>>();
  for (const sb of docs.filter((d) => d.type === 'structured-behaviour')) {
    const illustrates = Array.isArray(sb.data.illustrates) ? (sb.data.illustrates as unknown[]).map(String) : [];
    const tokens: string[] = [];
    for (const m of sb.body.matchAll(COVERS_MARKER_RE)) {
      m[1].split('|').forEach((t) => tokens.push(t.trim()));
    }
    for (const ucId of illustrates) {
      let set = byUc.get(ucId);
      if (!set) {
        set = new Set<string>();
        byUc.set(ucId, set);
      }
      for (const tok of tokens) set.add(tok);
    }
  }
  return byUc;
}

export function collectCoveredTokens(docs: PolicyDoc[]): Set<string> {
  const all = new Set<string>();
  for (const sb of docs.filter((d) => d.type === 'structured-behaviour')) {
    for (const m of sb.body.matchAll(COVERS_MARKER_RE)) {
      m[1].split('|').forEach((t) => all.add(t.trim()));
    }
  }
  return all;
}

export function validateSingleUcMarkers(uc: PolicyDoc, coveredTokens: Set<string>): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const pres = new Set<string>();
  for (const m of uc.body.matchAll(PRE_MARKER_RE)) {
    if (pres.has(m[1])) diags.push(diag('AISDLC004', uc.relFile, `Duplicate precondition '[${m[1]}]'`));
    pres.add(m[1]);
  }
  for (const m of uc.body.matchAll(FAIL_MARKER_RE)) {
    const [, failId, target] = m;
    const trimmed = target.trim();
    if (trimmed.startsWith('PRE-') && !pres.has(trimmed)) {
      diags.push(diag('AISDLC004', uc.relFile, `Failure '${failId}' references unknown '${trimmed}'`));
    }
    if (!coveredTokens.has(failId)) {
      diags.push(diag('AISDLC004', uc.relFile, `Failure '${failId}' lacks 1:1 SB-* [COVERS: ${failId}]`));
    }
  }
  return diags;
}

export function validateUcAndSbMarkers(docs: PolicyDoc[], legacyIds?: ReadonlySet<string>): PdacDiagnostic[] {
  const coveredByUc = collectCoveredTokensByUc(docs);
  return docs
    .filter((d) => d.type === 'use-case' && !legacyIds?.has(d.id))
    .flatMap((uc) => validateSingleUcMarkers(uc, coveredByUc.get(uc.id) ?? new Set<string>()));
}

export function hasValidScenarioRef(ver: unknown[]): boolean {
  return ver.length > 0 && ver.every((v) => typeof (v as Record<string, unknown>)?.['scenario-ref'] === 'string' && Boolean((v as Record<string, unknown>)['scenario-ref']));
}

export function validateQrVerificationParity(doc: PolicyDoc, legacyIds?: ReadonlySet<string>): PdacDiagnostic[] {
  const reqTypes = new Set(['functional-requirement', 'quality-requirement', 'security-requirement', 'privacy-requirement']);
  if (!reqTypes.has(doc.type) || legacyIds?.has(doc.id)) return [];
  const ver = Array.isArray(doc.data.verification) ? doc.data.verification : [];
  const diags: PdacDiagnostic[] = [];
  if (!hasValidScenarioRef(ver)) {
    diags.push(diag('AISDLC008', doc.relFile, `Requirement '${doc.id}' must use verification[].scenario-ref`, '/verification'));
  }
  const isSecOrPriv = doc.type === 'security-requirement' || doc.type === 'privacy-requirement';
  if (isSecOrPriv && (!doc.data['quality-attribute'] || !doc.data['applies-to'])) {
    diags.push(diag('AISDLC008', doc.relFile, `'${doc.type}' must define quality-attribute and applies-to`));
  }
  return diags;
}

export function extractPolicyDoc(full: string, rootDir: string): PolicyDoc | null {
  const relFile = path.relative(rootDir, full).replace(/\\/g, '/');
  const parsed = parseSafeYamlFrontmatter(fs.readFileSync(full, 'utf8'), relFile);
  if (!parsed.ok || !parsed.data) return null;
  return {
    relFile,
    id: String(parsed.data.id ?? ''),
    type: String(parsed.data.type ?? ''),
    data: parsed.data,
    body: parsed.body ?? '',
  };
}

export function evaluatePolicyDoc(doc: PolicyDoc, legacyIds: ReadonlySet<string>): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  if (!legacyIds.has(doc.id)) {
    diags.push(...validateBilingualSections(doc.type, doc.body, doc.relFile).filter((d) => d.code === 'AISDLC001'));
  }
  diags.push(...validateSbKeywords(doc));
  if (doc.type === 'domain-lifecycle') {
    const states = Array.isArray(doc.data.states) ? (doc.data.states as Array<Record<string, unknown>>) : [];
    diags.push(...checkLifecyclePolarity(doc, states), ...checkLifecycleDeadlocks(doc, states));
  }
  diags.push(...validateQrVerificationParity(doc, legacyIds));
  return diags;
}

/**
 * Validates AISDLC001-004 and AISDLC008 across specs/product, specs/security, and specs/privacy.
 */
export function validateAisdlcPolicies(
  options: { rootDir?: string; legacyIds?: ReadonlySet<string> } = {}
): { success: boolean; diagnostics: PdacDiagnostic[] } {
  const rootDir = options.rootDir || process.cwd();
  const legacyIds = options.legacyIds ?? readRatchetExemptions(rootDir);
  const dirs = ['product', 'security', 'privacy', path.join('specs', 'product'), path.join('specs', 'security'), path.join('specs', 'privacy')];
  const docs = dirs.flatMap((d) => walkMd(path.join(rootDir, d))).map((f) => extractPolicyDoc(f, rootDir)).filter((d): d is PolicyDoc => d !== null);
  const diags = docs.flatMap((doc) => evaluatePolicyDoc(doc, legacyIds));
  diags.push(...validateUcAndSbMarkers(docs, legacyIds));
  return { success: diags.length === 0, diagnostics: diags };
}

export const validatePdacPolicies = validateAisdlcPolicies;
