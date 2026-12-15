/**
 * AI-SDLC: Cytoscape Graph Elements Builder
 * Scans workspace artifacts and RTM traceability to build Graph Elements for Cytoscape.js.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  CytoscapeEdgeData,
  CytoscapeElement,
  CytoscapeNodeData,
  GraphNodeLayer,
  GraphNodeStatus,
  TraceabilityRow,
} from '../types/index.js';
import { parseSafeYamlFrontmatter } from '../pdac/yaml-frontmatter.js';
import { verifyPdacGraph } from '../verifiers/pdac-graph.js';
import { verifyTraceability } from '../verifiers/traceability.js';
import { walkMdFiles } from '../utils/fs.js';

export interface GraphElementsResult {
  elements: CytoscapeElement[];
  nodesByLayer: Record<GraphNodeLayer, number>;
  conformingCount: number;
  issueCount: number;
}

export interface ScannedArtifact {
  id: string;
  type: string;
  title: string;
  layer: GraphNodeLayer;
  filePath: string;
  content: string;
  frontmatter: Record<string, unknown>;
}

const NON_GRAPH_TYPES = new Set([
  'handoff', 'agent-handoff', 'tasks', 'task-plan',
  'spec-change-proposal', 'proposal', 'spec-design', 'spec-change-design',
  'design', 'delivery-spec', 'spec', 'pre-merge-audit-report',
  'user-design-feedback', 'release-kpis', 'session-telemetry',
  'license-manifest', 'mcp-config', 'user-manual', 'production-manual',
  'architecture-glossary', 'dpia-request', 'privacy-policy',
]);

const POISONED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isSafeGraphId(id: string): boolean {
  return Boolean(id) && !POISONED_KEYS.has(id);
}

const PREFIX_MAP: Record<string, { type: string; layer: GraphNodeLayer }> = {
  'ARCH-INTRO': { type: 'architecture-introduction', layer: 'product' },
  'JRN': { type: 'journey', layer: 'product' },
  'ACT-THREAT': { type: 'threat-actor', layer: 'product' },
  'ACT': { type: 'actor', layer: 'product' },
  'UC': { type: 'use-case', layer: 'product' },
  'TERM': { type: 'domain-term', layer: 'product' },
  'LC': { type: 'domain-lifecycle', layer: 'product' },
  'SB': { type: 'structured-behaviour', layer: 'product' },
  'BR': { type: 'business-rule', layer: 'product' },
  'BC': { type: 'bounded-context', layer: 'product' },
  'ABUSE': { type: 'abuse-case', layer: 'product' },
  'DATA-ASSET': { type: 'data-asset', layer: 'product' },
  'PRIV-ROPA': { type: 'privacy-ropa', layer: 'product' },
  'HAZ': { type: 'hazard', layer: 'product' },
  'SEC-ENC': { type: 'security-enclave', layer: 'architecture' },
  'CMP': { type: 'component', layer: 'architecture' },
  'ADR': { type: 'adr', layer: 'architecture' },
  'CON': { type: 'constraint', layer: 'requirement' },
  'SEC-REQ': { type: 'security-requirement', layer: 'requirement' },
  'PRIV-REQ': { type: 'privacy-requirement', layer: 'requirement' },
};

const TYPE_LOOKUP: Record<string, { type: string; layer: GraphNodeLayer }> = {
  'architecture-introduction': { type: 'architecture-introduction', layer: 'product' },
  'journey': { type: 'journey', layer: 'product' },
  'threat-actor': { type: 'threat-actor', layer: 'product' },
  'actor': { type: 'actor', layer: 'product' },
  'use-case': { type: 'use-case', layer: 'product' },
  'usecase': { type: 'use-case', layer: 'product' },
  'domain-term': { type: 'domain-term', layer: 'product' },
  'domain-lifecycle': { type: 'domain-lifecycle', layer: 'product' },
  'structured-behaviour': { type: 'structured-behaviour', layer: 'product' },
  'business-rule': { type: 'business-rule', layer: 'product' },
  'bounded-context': { type: 'bounded-context', layer: 'product' },
  'rule': { type: 'business-rule', layer: 'product' },
  'abuse-case': { type: 'abuse-case', layer: 'product' },
  'data-asset': { type: 'data-asset', layer: 'product' },
  'privacy-ropa': { type: 'privacy-ropa', layer: 'product' },
  'hazard': { type: 'hazard', layer: 'product' },
  'security-enclave': { type: 'security-enclave', layer: 'architecture' },
  'component': { type: 'component', layer: 'architecture' },
  'architecture-decision-record': { type: 'adr', layer: 'architecture' },
  'adr': { type: 'adr', layer: 'architecture' },
  'constraint': { type: 'constraint', layer: 'requirement' },
  'security-requirement': { type: 'security-requirement', layer: 'requirement' },
  'privacy-requirement': { type: 'privacy-requirement', layer: 'requirement' },
};

export function classifyArtifactLayerAndType(
  id: string,
  declaredType: string
): { type: string; layer: GraphNodeLayer } | null {
  if (!isSafeGraphId(id) || NON_GRAPH_TYPES.has(declaredType) || /^(HOF|AHOF|CHG|DSG|SPEC|TSK|UDF|AUDIT|DPIA)-/.test(id)) {
    return null;
  }
  for (const [prefix, mapping] of Object.entries(PREFIX_MAP)) {
    if (id.startsWith(`${prefix}-`)) return mapping;
  }
  if (TYPE_LOOKUP[declaredType]) return TYPE_LOOKUP[declaredType];
  return { type: declaredType || 'product', layer: 'product' };
}

function extractFrontmatter(fileContent: string, filePath = 'unknown'): Record<string, unknown> | null {
  const res = parseSafeYamlFrontmatter(fileContent, filePath);
  if (!res.ok || !res.data) return null;
  return res.data;
}

function toScannedArtifact(filePath: string, relPath: string): ScannedArtifact | null {
  const fileContent = fs.readFileSync(filePath, 'utf-8');
  const fm = extractFrontmatter(fileContent, relPath);
  const id = typeof fm?.id === 'string' ? fm.id.trim() : '';
  if (!isSafeGraphId(id)) return null;

  const declaredType = typeof fm?.type === 'string' ? fm.type.trim() : '';
  const classified = classifyArtifactLayerAndType(id, declaredType);
  if (!classified) return null;

  const title = typeof fm?.title === 'string' ? fm.title.trim() : id;
  const content = fileContent.replace(/^---\r?\n[\s\S]*?\r?\n---/, '').trim();
  return { id, type: classified.type, title, layer: classified.layer, filePath: relPath, content, frontmatter: fm! };
}

function parseAndCatalogArtifactFile(
  rootDir: string,
  filePath: string,
  scannedMap: Map<string, ScannedArtifact>,
  archViewByBasename: Map<string, ScannedArtifact>
): void {
  const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
  if (relPath.includes('/changes/') || relPath.startsWith('changes/')) return;
  const scannedArt = toScannedArtifact(filePath, relPath);
  if (!scannedArt) return;

  if (scannedArt.layer === 'architecture' && scannedArt.type === 'architecture') {
    archViewByBasename.set(path.basename(relPath), scannedArt);
  } else {
    scannedMap.set(scannedArt.id, scannedArt);
  }
}

export function scanWorkspaceArtifacts(rootDir: string) {
  const scannedArtifactsMap = new Map<string, ScannedArtifact>();
  const archViewByBasename = new Map<string, ScannedArtifact>();
  const artifactDirs = ['product', 'architecture', 'specs', 'security', 'privacy'];
  for (const dirName of artifactDirs) {
    const fullDirPath = path.join(rootDir, dirName);
    if (fs.existsSync(fullDirPath)) {
      for (const f of walkMdFiles(fullDirPath)) {
        parseAndCatalogArtifactFile(rootDir, f, scannedArtifactsMap, archViewByBasename);
      }
    }
  }
  return { scannedArtifactsMap, archViewByBasename };
}

const UPSTREAM_PREFIX_TYPES: ReadonlyArray<readonly [string, string]> = [
  ['ARCH-INTRO-', 'architecture-introduction'],
  ['ACT-', 'actor'],
  ['UC-', 'use-case'],
  ['TERM-', 'domain-term'],
  ['LC-', 'domain-lifecycle'],
  ['SB-', 'structured-behaviour'],
  ['CON-', 'constraint'],
  ['BR-', 'business-rule'],
  ['ABUSE-', 'abuse-case'],
  ['DATA-ASSET-', 'data-asset'],
  ['PRIV-ROPA-', 'privacy-ropa'],
];

function resolveUpstreamType(u: string): string {
  for (const [prefix, type] of UPSTREAM_PREFIX_TYPES) {
    if (u.startsWith(prefix)) return type;
  }
  return 'product';
}

function addTraceUpstreamEdges(
  r: TraceabilityRow,
  status: GraphNodeStatus,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  for (const up of r.productTraces.split(',')) {
    const u = up.trim();
    if (!u || u === 'NINGUNO' || u === 'NONE') continue;
    const isAbuse = u.startsWith('ABUSE-');
    const isArchIntro = u.startsWith('ARCH-INTRO-');
    const rel = isAbuse ? 'mitigated-by' : isArchIntro ? 'defines-goal' : 'derives-from';
    addEdge({ id: `edge-${u}-${r.id}`, source: u, target: r.id, label: rel, relation: rel, status });
    if (!nodeMap.has(u)) {
      nodeMap.set(u, { id: u, label: u, title: u, type: resolveUpstreamType(u), layer: 'product', status: 'COMPLIANT' });
    }
  }
}

function resolveArchType(a: string): string {
  if (a.startsWith('CMP-')) return 'component';
  if (a.startsWith('ADR-')) return 'adr';
  if (a.startsWith('SEC-ENC-')) return 'security-enclave';
  return 'architecture';
}

function ensureArchNode(
  a: string,
  archViewByBasename: Map<string, ScannedArtifact>,
  nodeMap: Map<string, CytoscapeNodeData>
): void {
  if (nodeMap.has(a)) return;
  const viewArt = archViewByBasename.get(a);
  nodeMap.set(a, {
    id: a,
    label: a,
    title: viewArt?.title || a,
    type: resolveArchType(a),
    layer: 'architecture',
    status: 'COMPLIANT',
    filePath: viewArt?.filePath,
    content: viewArt?.content,
  });
}

function addTraceArchEdges(
  r: TraceabilityRow,
  status: GraphNodeStatus,
  archViewByBasename: Map<string, ScannedArtifact>,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  for (const arch of r.archTraces.split(',')) {
    const a = arch.trim();
    if (!a || a === 'NINGUNO' || a === 'NONE') continue;
    addEdge({ id: `edge-${r.id}-${a}`, source: r.id, target: a, label: 'satisfies', relation: 'satisfies', status });
    ensureArchNode(a, archViewByBasename, nodeMap);
  }
}

function loadTestContentPreview(filePath: string): string | undefined {
  if (!fs.existsSync(filePath)) return undefined;
  try {
    const testContent = fs.readFileSync(filePath, 'utf-8');
    const lang = filePath.endsWith('.feature') ? 'gherkin' : 'typescript';
    const preview = testContent.substring(0, 1500) + (testContent.length > 1500 ? '\n... (truncated)' : '');
    return '```' + lang + '\n' + preview + '\n```';
  } catch {
    return undefined;
  }
}

function ensureTestNode(t: string, testId: string, rootDir: string, nodeMap: Map<string, CytoscapeNodeData>): void {
  if (nodeMap.has(testId)) return;
  const fullTestPath = path.isAbsolute(t) ? t : path.join(rootDir, t);
  nodeMap.set(testId, {
    id: testId,
    label: path.basename(t),
    title: t,
    type: t.endsWith('.feature') ? 'bdd-feature' : 'code-test',
    layer: 'test',
    status: 'COMPLIANT',
    filePath: t,
    content: loadTestContentPreview(fullTestPath),
  });
}

function addTraceTestEdges(
  r: TraceabilityRow,
  status: GraphNodeStatus,
  rootDir: string,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  for (const tst of r.testTraces.split(',')) {
    const t = tst.trim();
    if (!t || t === 'NINGUNO' || t === 'NONE') continue;
    const testId = t.replace(/[^a-zA-Z0-9_-]/g, '_');
    addEdge({ id: `edge-${r.id}-${testId}`, source: r.id, target: testId, label: 'verified-by', relation: 'verified-by', status });
    ensureTestNode(t, testId, rootDir, nodeMap);
  }
}

export function resolveReqNodeType(id: string): string {
  if (id.startsWith('SEC-REQ-')) return 'security-requirement';
  if (id.startsWith('PRIV-REQ-')) return 'privacy-requirement';
  return id.startsWith('CON-') ? 'constraint' : 'requirement';
}

export function splitTraceList(raw: string): string[] {
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

function buildReqNode(r: TraceabilityRow, status: GraphNodeStatus): CytoscapeNodeData {
  return {
    id: r.id,
    label: r.id,
    title: r.title,
    type: resolveReqNodeType(r.id),
    layer: 'requirement',
    status,
    content: r.content,
    filePath: r.filePath,
    details: { productStatus: r.productStatus, archStatus: r.archStatus, testStatus: r.testStatus, hofId: r.hofId },
    upstream: splitTraceList(r.productTraces),
    downstream: [...splitTraceList(r.archTraces), ...splitTraceList(r.testTraces)],
  };
}

export function processTraceabilityRequirements(
  rows: TraceabilityRow[],
  archViewByBasename: Map<string, ScannedArtifact>,
  rootDir: string,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  for (const r of rows) {
    const isOk =
      (r.productStatus === 'COMPLIANT' || r.productStatus === 'CONFORME') &&
      (r.archStatus === 'COMPLIANT' || r.archStatus === 'CONFORME') &&
      (r.testStatus === 'COMPLIANT' || r.testStatus === 'CONFORME');
    const status: GraphNodeStatus = isOk ? 'COMPLIANT' : 'ORPHAN';
    nodeMap.set(r.id, buildReqNode(r, status));
    addTraceUpstreamEdges(r, status, nodeMap, addEdge);
    addTraceArchEdges(r, status, archViewByBasename, nodeMap, addEdge);
    addTraceTestEdges(r, status, rootDir, nodeMap, addEdge);
  }
}

const GENERIC_TYPES = new Set(['', 'product', 'architecture', 'usecase', 'rule']);

function enrichExistingNode(n: CytoscapeNodeData, art: ScannedArtifact): void {
  if (!n.filePath) n.filePath = art.filePath;
  if ((!n.title || n.title === n.id) && art.title) n.title = art.title;
  if (!n.content) n.content = art.content;
  if (art.type && GENERIC_TYPES.has(n.type)) n.type = art.type;
}

export function registerScannedArtifactNodes(
  scannedMap: Map<string, ScannedArtifact>,
  nodeMap: Map<string, CytoscapeNodeData>
): void {
  for (const art of scannedMap.values()) {
    if (!nodeMap.has(art.id)) {
      nodeMap.set(art.id, {
        id: art.id,
        label: art.id,
        title: art.title,
        type: art.type,
        layer: art.layer,
        status: 'COMPLIANT',
        filePath: art.filePath,
        content: art.content,
      });
    } else {
      enrichExistingNode(nodeMap.get(art.id)!, art);
    }
  }
}

function ensureNodeExists(
  id: string,
  nodeMap: Map<string, CytoscapeNodeData>,
  fallbackType?: string,
  fallbackLayer: GraphNodeLayer = 'product'
): void {
  if (!isSafeGraphId(id)) return;
  if (!nodeMap.has(id)) {
    const classification = classifyArtifactLayerAndType(id, fallbackType || '');
    const type = classification?.type || fallbackType || 'product';
    const layer = classification?.layer || fallbackLayer;
    nodeMap.set(id, {
      id,
      label: id,
      title: id,
      type,
      layer,
      status: 'COMPLIANT',
    });
  }
}

function connectTargets(
  sourceId: string,
  rawTargets: unknown,
  relation: string,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void,
  defaultType?: string,
  defaultLayer: GraphNodeLayer = 'product'
): void {
  if (!isSafeGraphId(sourceId)) return;
  const list = Array.isArray(rawTargets) ? rawTargets : (typeof rawTargets === 'string' ? [rawTargets] : []);
  for (const item of list) {
    if (typeof item === 'string' && item.trim()) {
      const targetId = item.trim();
      if (!isSafeGraphId(targetId)) continue;
      ensureNodeExists(sourceId, nodeMap, defaultType, defaultLayer);
      ensureNodeExists(targetId, nodeMap, defaultType, defaultLayer);
      addEdge({ id: `edge-${sourceId}-${targetId}`, source: sourceId, target: targetId, label: relation, relation, status: 'COMPLIANT' });
    }
  }
}

function connectIntroRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const fm = art.frontmatter;
  connectTargets(art.id, fm['cites-product-actors'], 'identifies', nodeMap, addEdge, 'actor', 'product');
  connectTargets(art.id, fm['cites-journeys'], 'envisions', nodeMap, addEdge, 'journey', 'product');
  const citedGoals = fm['cites-quality-goals'];
  const list = Array.isArray(citedGoals) ? citedGoals : [];
  for (const qrId of list) {
    if (typeof qrId === 'string' && qrId.trim()) {
      const q = qrId.trim();
      const qType = q.startsWith('SEC-REQ-')
        ? 'security-requirement'
        : q.startsWith('PRIV-REQ-')
          ? 'privacy-requirement'
          : 'requirement';
      connectTargets(art.id, [q], 'defines-goal', nodeMap, addEdge, qType, 'requirement');
    }
  }
}

export function resolveJourneyPersona(fm: Record<string, unknown>): string | undefined {
  if (typeof fm['primary-actor'] === 'string') return fm['primary-actor'];
  if (typeof fm.persona === 'string') return fm.persona;
  return typeof fm.actor === 'string' ? fm.actor : undefined;
}

export function resolveJourneyUseCases(fm: Record<string, unknown>): unknown {
  const stepUcs = Array.isArray(fm.steps)
    ? fm.steps.map((s) => (typeof s === 'string' ? s : String((s as Record<string, unknown>)?.['use-case'] ?? ''))).filter(Boolean)
    : [];
  return fm['related-use-cases'] || fm['use-cases'] || (stepUcs.length > 0 ? stepUcs : undefined);
}

function connectJourneyRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const persona = resolveJourneyPersona(art.frontmatter);
  if (persona) {
    connectTargets(persona, [art.id], 'pursues', nodeMap, addEdge, 'actor', 'product');
  }
  connectTargets(art.id, resolveJourneyUseCases(art.frontmatter), 'decomposes-into', nodeMap, addEdge, 'use-case', 'product');
}

function toList(val: unknown): string[] {
  if (Array.isArray(val)) return val.filter((x): x is string => typeof x === 'string');
  if (typeof val === 'string') return [val];
  return [];
}

function connectActors(actors: unknown, targetId: string, nodeMap: Map<string, CytoscapeNodeData>, addEdge: (e: CytoscapeEdgeData) => void): void {
  for (const a of toList(actors)) {
    connectTargets(a, [targetId], 'initiates', nodeMap, addEdge, 'actor', 'product');
  }
}

function connectRules(rules: unknown, targetId: string, nodeMap: Map<string, CytoscapeNodeData>, addEdge: (e: CytoscapeEdgeData) => void): void {
  for (const r of toList(rules)) {
    connectTargets(r, [targetId], 'governs', nodeMap, addEdge, 'business-rule', 'product');
  }
}

function connectUseCaseRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const fm = art.frontmatter;
  const primaryActor = fm['primary-actor'] || fm.actor;
  if (typeof primaryActor === 'string') {
    connectTargets(primaryActor, [art.id], 'initiates', nodeMap, addEdge, 'actor', 'product');
  }
  connectActors(fm['supporting-actors'] || fm['secondary-actors'], art.id, nodeMap, addEdge);
  connectRules(fm['governed-by'] || fm['business-rules'], art.id, nodeMap, addEdge);
  connectTargets(art.id, fm['uses-terms'], 'uses-term', nodeMap, addEdge, 'domain-term', 'product');
}

function connectBusinessRuleRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  for (const tgt of toList(art.frontmatter['governs'] || art.frontmatter['applies-to'])) {
    const t = tgt.trim();
    if (t && isSafeGraphId(t)) {
      addEdge({ id: `edge-${art.id}-${t}`, source: art.id, target: t, label: 'governs', relation: 'governs', status: 'COMPLIANT' });
    }
  }
  connectTargets(art.id, art.frontmatter['uses-terms'], 'uses-term', nodeMap, addEdge, 'domain-term', 'product');
}

export function connectLifecycleRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const fm = art.frontmatter;
  connectTargets(art.id, fm.subject, 'governs-term', nodeMap, addEdge, 'domain-term', 'product');
  connectTargets(art.id, fm['uses-terms'], 'uses-term', nodeMap, addEdge, 'domain-term', 'product');
}

export function connectStructuredBehaviourRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const fm = art.frontmatter;
  connectTargets(art.id, fm.illustrates, 'illustrates', nodeMap, addEdge, 'requirement', 'requirement');
  connectTargets(art.id, fm['covers-transition'], 'covers-transition', nodeMap, addEdge, 'domain-lifecycle', 'product');
  connectTargets(art.id, fm['uses-terms'], 'uses-term', nodeMap, addEdge, 'domain-term', 'product');
}

function connectSecondaryThreatActors(actors: unknown, targetId: string, nodeMap: Map<string, CytoscapeNodeData>, addEdge: (e: CytoscapeEdgeData) => void): void {
  for (const sa of toList(actors)) {
    const type = sa.startsWith('ACT-THREAT-') ? 'threat-actor' : 'actor';
    connectTargets(sa, [targetId], 'threatens', nodeMap, addEdge, type, 'product');
  }
}

function connectAbuseTargets(targets: unknown, sourceId: string, nodeMap: Map<string, CytoscapeNodeData>, addEdge: (e: CytoscapeEdgeData) => void): void {
  for (const t of toList(targets)) {
    const id = t.trim();
    if (nodeMap.has(id)) {
      addEdge({ id: `edge-${sourceId}-${id}`, source: sourceId, target: id, label: 'targets', relation: 'targets', status: 'COMPLIANT' });
    }
  }
}

function connectAbuseMitigations(mitigations: unknown, sourceId: string, nodeMap: Map<string, CytoscapeNodeData>, addEdge: (e: CytoscapeEdgeData) => void): void {
  for (const s of toList(mitigations)) {
    const id = s.trim();
    if (id) {
      const sType = id.startsWith('SEC-REQ-') ? 'security-requirement' : 'requirement';
      connectTargets(sourceId, [id], 'mitigated-by', nodeMap, addEdge, sType, 'requirement');
    }
  }
}

function connectAbuseCaseRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const fm = art.frontmatter;
  const threatActor = fm['primary-threat-actor'] || fm['threat-actor'] || fm.actor;
  if (typeof threatActor === 'string') {
    connectTargets(threatActor, [art.id], 'threatens', nodeMap, addEdge, 'threat-actor', 'product');
  }
  connectSecondaryThreatActors(fm['secondary-actors'] || fm['supporting-actors'], art.id, nodeMap, addEdge);
  connectAbuseTargets(fm['targets-use-case'] || fm['targets-use-cases'] || fm['targets'], art.id, nodeMap, addEdge);
  connectAbuseMitigations(fm['mitigated-by'], art.id, nodeMap, addEdge);
}

function connectDataAssetRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const fm = art.frontmatter;
  for (const subj of toList(fm['data-subjects'])) {
    connectTargets(subj.trim(), [art.id], 'owns-data', nodeMap, addEdge, 'actor', 'product');
  }
  const owner = typeof fm['owner-bounded-context'] === 'string' ? fm['owner-bounded-context'].trim() : '';
  if (owner && owner.startsWith('CMP-')) {
    connectTargets(art.id, [owner], 'satisfies', nodeMap, addEdge, 'component', 'architecture');
  }
}

function connectPrivacyRopaRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const fm = art.frontmatter;
  for (const uc of toList(fm['use-cases'])) {
    connectTargets(uc.trim(), [art.id], 'derives-from', nodeMap, addEdge, 'use-case', 'product');
  }
  for (const asset of toList(fm['data-assets'])) {
    connectTargets(asset.trim(), [art.id], 'governs', nodeMap, addEdge, 'data-asset', 'product');
  }
  for (const req of toList(fm['mitigated-by'])) {
    connectTargets(art.id, [req.trim()], 'mitigated-by', nodeMap, addEdge, 'privacy-requirement', 'requirement');
  }
}

export function connectVerificationScenarios(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const verif = art.frontmatter.verification;
  if (!Array.isArray(verif)) return;
  for (const v of verif) {
    const ref = v && typeof v === 'object' ? (v as Record<string, unknown>)['scenario-ref'] : undefined;
    if (typeof ref === 'string') {
      connectTargets(art.id, ref, 'verified-by-scenario', nodeMap, addEdge, 'structured-behaviour', 'product');
    }
  }
}

export function connectReverseRequirementLinks(
  artId: string,
  rawIds: unknown,
  relation: string,
  targetType: string,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  for (const item of toList(rawIds)) {
    const id = item.trim();
    if (id) connectTargets(id, [artId], relation, nodeMap, addEdge, targetType, 'product');
  }
}

function connectRequirementMitigations(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  const fm = art.frontmatter;
  connectTargets(art.id, fm['uses-terms'], 'uses-term', nodeMap, addEdge, 'domain-term', 'product');
  connectTargets(art.id, fm['derived-from'] || fm['derives-from'], 'derived-from', nodeMap, addEdge, 'use-case', 'product');
  connectVerificationScenarios(art, nodeMap, addEdge);
  connectReverseRequirementLinks(art.id, fm['mitigates-abuse-case'], 'mitigated-by', 'abuse-case', nodeMap, addEdge);
  connectReverseRequirementLinks(art.id, fm['governs-ropa'], 'mitigated-by', 'privacy-ropa', nodeMap, addEdge);
  connectReverseRequirementLinks(art.id, fm['protects-data-assets'], 'governs', 'data-asset', nodeMap, addEdge);
}

function connectAdrRelationships(art: ScannedArtifact, nodeMap: Map<string, CytoscapeNodeData>, addEdge: (e: CytoscapeEdgeData) => void): void {
  for (const cmp of toList(art.frontmatter['affects-components'])) {
    const id = cmp.trim();
    if (nodeMap.has(id)) {
      addEdge({ id: `edge-${art.id}-${id}`, source: art.id, target: id, label: 'governs', relation: 'governs', status: 'COMPLIANT' });
    }
  }
}

export function resolveBcComponentIds(art: ScannedArtifact): string[] {
  const cmps = toList(art.frontmatter['components-involved'] || art.frontmatter.components);
  if (cmps.length > 0) return cmps;
  return Array.from(new Set((art.content || '').match(/\bCMP-[A-Z0-9]+(?:-[A-Z0-9]+)*\b/g) || []));
}

function connectBoundedContextRelationships(
  art: ScannedArtifact,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  for (const cmp of resolveBcComponentIds(art)) {
    const id = cmp.trim();
    if (id) connectTargets(art.id, [id], 'encompasses', nodeMap, addEdge, 'component', 'architecture');
  }

  const cm = art.frontmatter['context-mapping'] as Record<string, unknown> | undefined;
  if (cm && typeof cm === 'object') {
    for (const up of toList(cm['upstream-dependencies'])) {
      const id = up.trim();
      if (id) {
        connectTargets(art.id, [id], 'depends-on', nodeMap, addEdge, 'bounded-context', 'product');
      }
    }
  }
}

function connectEnclaveRelationships(art: ScannedArtifact, nodeMap: Map<string, CytoscapeNodeData>, addEdge: (e: CytoscapeEdgeData) => void): void {
  for (const sec of toList(art.frontmatter['enforced-by'])) {
    const id = sec.trim();
    if (nodeMap.has(id)) {
      addEdge({ id: `edge-${id}-${art.id}`, source: id, target: art.id, label: 'satisfies', relation: 'satisfies', status: 'COMPLIANT' });
    }
  }
}

type ConnectorFn = (art: ScannedArtifact, nodeMap: Map<string, CytoscapeNodeData>, addEdge: (e: CytoscapeEdgeData) => void) => void;

const CONNECTOR_MAP: Record<string, ConnectorFn> = {
  'architecture-introduction': connectIntroRelationships,
  'journey': connectJourneyRelationships,
  'use-case': connectUseCaseRelationships,
  'domain-lifecycle': connectLifecycleRelationships,
  'structured-behaviour': connectStructuredBehaviourRelationships,
  'business-rule': connectBusinessRuleRelationships,
  'abuse-case': connectAbuseCaseRelationships,
  'data-asset': connectDataAssetRelationships,
  'privacy-ropa': connectPrivacyRopaRelationships,
  'constraint': connectRequirementMitigations,
  'requirement': connectRequirementMitigations,
  'security-requirement': connectRequirementMitigations,
  'privacy-requirement': connectRequirementMitigations,
  'adr': connectAdrRelationships,
  'bounded-context': connectBoundedContextRelationships,
  'security-enclave': connectEnclaveRelationships,
};

export function connectArtifactRelationships(
  scannedMap: Map<string, ScannedArtifact>,
  nodeMap: Map<string, CytoscapeNodeData>,
  addEdge: (e: CytoscapeEdgeData) => void
): void {
  for (const art of scannedMap.values()) {
    const handler = CONNECTOR_MAP[art.type];
    if (handler) handler(art, nodeMap, addEdge);
  }
}

function updateTracesForEdge(e: CytoscapeEdgeData, nodeMap: Map<string, CytoscapeNodeData>): void {
  const srcNode = nodeMap.get(e.source);
  const tgtNode = nodeMap.get(e.target);
  if (!srcNode || !tgtNode) return;
  srcNode.downstream = srcNode.downstream || [];
  if (!srcNode.downstream.includes(e.target)) srcNode.downstream.push(e.target);
  tgtNode.upstream = tgtNode.upstream || [];
  if (!tgtNode.upstream.includes(e.source)) tgtNode.upstream.push(e.source);
}

function buildNodeElements(
  nodeMap: Map<string, CytoscapeNodeData>,
  nodesByLayer: Record<GraphNodeLayer, number>
): { elements: CytoscapeElement[]; conformingCount: number; issueCount: number } {
  let conformingCount = 0;
  let issueCount = 0;
  const elements: CytoscapeElement[] = [];

  for (const n of nodeMap.values()) {
    nodesByLayer[n.layer] = (nodesByLayer[n.layer] || 0) + 1;
    if (n.status === 'COMPLIANT' || n.status === 'CONFORME') {
      conformingCount++;
    } else {
      issueCount++;
    }
    elements.push({ group: 'nodes', data: n, classes: `layer-${n.layer} type-${n.type} status-${n.status.toLowerCase()}` });
  }

  return { elements, conformingCount, issueCount };
}

function buildEdgeElements(
  edges: CytoscapeEdgeData[],
  nodeMap: Map<string, CytoscapeNodeData>
): CytoscapeElement[] {
  return edges
    .filter((e) => nodeMap.has(e.source) && nodeMap.has(e.target))
    .map((e) => ({
      group: 'edges',
      data: e,
      classes: `relation-${e.relation} status-${e.status?.toLowerCase() || 'compliant'}`,
    }));
}

export function assembleGraphElementsResult(
  nodeMap: Map<string, CytoscapeNodeData>,
  edges: CytoscapeEdgeData[],
  driftTargets: Set<string>
): GraphElementsResult {
  for (const [id, node] of nodeMap.entries()) {
    if (driftTargets.has(id)) node.status = 'DRIFT';
  }
  const validEdges = edges.filter((e) => nodeMap.has(e.source) && nodeMap.has(e.target));
  for (const e of validEdges) {
    updateTracesForEdge(e, nodeMap);
  }

  const nodesByLayer: Record<GraphNodeLayer, number> = { product: 0, requirement: 0, architecture: 0, test: 0 };
  const { elements: nodeElements, conformingCount, issueCount } = buildNodeElements(nodeMap, nodesByLayer);
  const edgeElements = buildEdgeElements(validEdges, nodeMap);

  return {
    elements: [...nodeElements, ...edgeElements],
    nodesByLayer,
    conformingCount,
    issueCount,
  };
}

/**
 * Builds the graph elements (nodes & edges) for Cytoscape.js.
 */
export function buildGraphElements(rootDir: string = process.cwd()): GraphElementsResult {
  const pdac = verifyPdacGraph({ rootDir });
  const trace = verifyTraceability({ rootDir });

  const nodeMap = new Map<string, CytoscapeNodeData>();
  const edges: CytoscapeEdgeData[] = [];
  const edgeKeySet = new Set<string>();
  const driftTargets = new Set(pdac.drifts.map((d) => d.targetId));

  const addEdge = (e: CytoscapeEdgeData) => {
    const key = `${e.source}->${e.target}:${e.relation}`;
    if (!edgeKeySet.has(key)) {
      edgeKeySet.add(key);
      edges.push(e);
    }
  };

  const { scannedArtifactsMap, archViewByBasename } = scanWorkspaceArtifacts(rootDir);
  processTraceabilityRequirements(trace.rows, archViewByBasename, rootDir, nodeMap, addEdge);
  registerScannedArtifactNodes(scannedArtifactsMap, nodeMap);
  connectArtifactRelationships(scannedArtifactsMap, nodeMap, addEdge);

  return assembleGraphElementsResult(nodeMap, edges, driftTargets);
}
