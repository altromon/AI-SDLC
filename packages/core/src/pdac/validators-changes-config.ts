/**
 * AI-SDLC: PDaC Product-Change & Config Validators
 * Covers: PRODUCT020-029, PRODUCT033-034, PRODUCT050-052, PRODUCT108
 * Cites: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-04
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import type { PdacDiagnostic } from './diagnostics.js';
import { parseSafeYamlFrontmatter, parseSafeYamlObject } from './yaml-frontmatter.js';
import { contentDigestFile } from './digest.js';
import type { PdacSchemaRegistry } from './schema-registry.js';
import type { ParsedProductArtifact } from './validators-baseline.js';

export function diag(code: string, severity: 'error' | 'warning', file: string, message: string, field?: string): PdacDiagnostic {
  return { code, severity, file, message, field };
}

export function checkManagedFiles(rootDir: string, rel: string, data: Record<string, unknown>): PdacDiagnostic[] {
  const managed = Array.isArray(data['managed-files']) ? (data['managed-files'] as Array<Record<string, unknown>>) : [];
  const diags: PdacDiagnostic[] = [];
  for (const m of managed) {
    const mPath = typeof m.path === 'string' ? path.join(rootDir, m.path) : '';
    if (!mPath || !fs.existsSync(mPath)) {
      diags.push(diag('PRODUCT052', 'error', rel, `Expected managed file missing: ${String(m.path ?? '')}`));
    } else if (typeof m.digest === 'string' && contentDigestFile(mPath) !== m.digest) {
      diags.push(diag('PRODUCT051', 'error', String(m.path), 'Managed integration file modified by hand'));
    }
  }
  return diags;
}

export function validateConfigFile(rootDir: string, registry: PdacSchemaRegistry): PdacDiagnostic[] {
  const cfgPath = path.join(rootDir, 'specs', 'product', 'config.yaml');
  if (!fs.existsSync(cfgPath)) return [];
  const rel = 'specs/product/config.yaml';
  const parsed = parseSafeYamlObject(fs.readFileSync(cfgPath, 'utf8'), rel);
  if (!parsed.ok || !parsed.data) return parsed.diagnostics;

  const diags: PdacDiagnostic[] = [];
  if (registry.getSchema('config')) {
    for (const err of registry.validate('config', parsed.data).errors) {
      diags.push(diag('PRODUCT050', 'error', rel, err.message, err.path));
    }
  }
  return [...diags, ...checkManagedFiles(rootDir, rel, parsed.data)];
}

export function collectChangeFiles(rootDir: string): string[] {
  const changesDir = path.join(rootDir, 'specs', 'product', 'changes');
  if (!fs.existsSync(changesDir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(changesDir, { withFileTypes: true })) {
    const full = path.join(changesDir, entry.name);
    if (entry.isDirectory()) {
      const chg = path.join(full, 'change.md');
      if (fs.existsSync(chg)) out.push(chg);
    } else if (entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

export function hasOpenQuestionsListItem(body: string): boolean {
  const m = body.match(/##\s+(?:Open Questions|Preguntas Abiertas)\b([\s\S]*?)(?:\n##\s|$)/i);
  return Boolean(m && /^\s*[-*]\s+\S+/m.test(m[1]));
}

export function hasDanglingActiveRef(id: string, baselineById: Map<string, ParsedProductArtifact>): boolean {
  return Array.from(baselineById.values()).some((a) => a.status === 'active' && JSON.stringify(a.data).includes(id));
}

export function checkModifyOrRemoveOp(
  rel: string,
  kind: string,
  id: string,
  idx: number,
  baselineById: Map<string, ParsedProductArtifact>,
  liveTargets: Map<string, string>
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const field = `/operations/${idx}/id`;
  if (!baselineById.has(id)) {
    diags.push(diag(kind === 'modify' ? 'PRODUCT021' : 'PRODUCT022', 'error', rel, `Missing '${id}'`, field));
  }
  const prevOwner = liveTargets.get(id);
  if (prevOwner && prevOwner !== rel) diags.push(diag('PRODUCT025', 'error', rel, `Overlap '${id}'`, field));
  liveTargets.set(id, rel);
  if (kind === 'remove' && hasDanglingActiveRef(id, baselineById)) {
    diags.push(diag('PRODUCT024', 'error', rel, `Dangling active ref '${id}'`, field));
  }
  return diags;
}

export function checkOpTargetFile(rel: string, op: Record<string, unknown>, idx: number): PdacDiagnostic[] {
  if (typeof op.file !== 'string') return [];
  if (fs.existsSync(path.join(path.dirname(rel), op.file))) return [];
  return [diag('PRODUCT026', 'error', rel, `Proposed file '${op.file}' mismatches operations`, `/operations/${idx}/file`)];
}

export function checkSingleChangeOp(
  rel: string,
  op: Record<string, unknown>,
  idx: number,
  seenOps: Set<string>,
  baselineById: Map<string, ParsedProductArtifact>,
  liveTargets: Map<string, string>
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const kind = String(op.op ?? '');
  const id = String(op.id ?? '');
  if (seenOps.has(id)) diags.push(diag('PRODUCT023', 'error', rel, `Duplicate overlay id '${id}'`, `/operations/${idx}/id`));
  seenOps.add(id);

  if (kind === 'add' && baselineById.has(id)) {
    diags.push(diag('PRODUCT020', 'error', rel, `Change add '${id}' already exists in baseline`, `/operations/${idx}/id`));
  } else if (kind === 'modify' || kind === 'remove') {
    diags.push(...checkModifyOrRemoveOp(rel, kind, id, idx, baselineById, liveTargets));
  }
  return [...diags, ...checkOpTargetFile(rel, op, idx)];
}

export function validateChangeOps(
  rel: string,
  data: Record<string, unknown>,
  baselineById: Map<string, ParsedProductArtifact>,
  liveTargets: Map<string, string>,
  diags: PdacDiagnostic[]
): void {
  const ops = Array.isArray(data.operations) ? (data.operations as Array<Record<string, unknown>>) : [];
  const seenOps = new Set<string>();
  ops.forEach((op, i) => diags.push(...checkSingleChangeOp(rel, op, i, seenOps, baselineById, liveTargets)));
}

export function checkImpactFlags(rel: string, data: Record<string, unknown>, diags: PdacDiagnostic[]): void {
  const unaccounted = Array.isArray(data['unaccounted-impacts']) ? data['unaccounted-impacts'] : [];
  if (unaccounted.length > 0) {
    diags.push(diag('PRODUCT029', 'error', rel, 'Direct model impact unaccounted'));
    if (data['apply-requested'] === true) diags.push(diag('PRODUCT034', 'error', rel, 'Unaccounted model impact blocks apply'));
  }
  if (data['unaffected-impact-stale'] === true) diags.push(diag('PRODUCT033', 'error', rel, 'Stale unaffected-impact acknowledgement'));
}

export function validateChangeGovernance(rel: string, data: Record<string, unknown>, body: string, diags: PdacDiagnostic[]): void {
  const status = String(data.status ?? 'draft');
  if (data['apply-requested'] === true && status !== 'approved') {
    diags.push(diag('PRODUCT028', 'error', rel, `Change apply attempted when status is '${status}'`, '/status'));
  }
  if (data['base-revision-compatible'] === false) {
    diags.push(diag('PRODUCT027', 'error', rel, 'base-revision incompatible at change apply', '/base-revision'));
  }
  checkImpactFlags(rel, data, diags);
  if (status === 'approved' && hasOpenQuestionsListItem(body)) diags.push(diag('PRODUCT108', 'warning', rel, 'Open questions remain'));
}

/**
 * Validates PDaC config.yaml and product-change specs under specs/product/changes/.
 */
export function validateChangesAndConfig(
  rootDir: string,
  registry: PdacSchemaRegistry,
  baselineArtifacts: ParsedProductArtifact[]
): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [...validateConfigFile(rootDir, registry)];
  const baselineById = new Map(baselineArtifacts.map((a) => [a.id, a]));
  const liveTargets = new Map<string, string>();

  for (const fullPath of collectChangeFiles(rootDir)) {
    const rel = path.relative(rootDir, fullPath).replace(/\\/g, '/');
    const parsed = parseSafeYamlFrontmatter(fs.readFileSync(fullPath, 'utf8'), rel);
    if (!parsed.ok || !parsed.data) { diags.push(...parsed.diagnostics); continue; }
    validateChangeOps(rel, parsed.data, baselineById, liveTargets, diags);
    validateChangeGovernance(rel, parsed.data, parsed.body ?? '', diags);
  }
  return diags;
}
