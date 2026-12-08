import { resolveDeterministicDate } from '../utils/time.js';
/**
 * AI-SDLC: Product Definition as Code (PDaC) Graph & Cryptographic Drift Verifier
 */

import { execFileSync } from 'node:child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { contentDigestBytes } from '../pdac/digest.js';
import { evaluatePdacV5Ratchet } from '../pdac/v5-ratchet.js';
import { verifyPdacModel } from '../pdac/verify-model.js';
import { validateAisdlcPolicies } from '../pdac/validators-aisdlc-policy.js';
import {
  checkSiblingAndEscape,
  checkSymlinkEscapesRealRoot,
  resolveRealRoot,
  validateRawInputs,
} from '../migrate/fs-jail.js';
import {
  PdacDrift,
  PdacGraphOptions,
  PdacGraphResult,
  PdacInvalidAnchor,
  PdacNode,
  PdacUnresolvedCitation,
  PdacSyncDetail,
  PdacSyncOptions,
  PdacSyncResult,
} from '../types/index.js';
import { walkMdFiles } from '../utils/fs.js';

export function extractSemanticContent(content: string): string {
  let normalized = content.replace(/\r\n/g, '\n');
  // Strip revision history section (heading and everything after, up to next same/higher heading or end of file)
  normalized = normalized.replace(/(?:\n|^)##?\s+.*(?:Historial de Revisiones|Revision History)(?:[\s\S]*?(?=(?:\n##?\s+[^\n]+)|\s*$))/i, '');
  // Also strip standalone revision history table if not under heading
  normalized = normalized.replace(/(?:\n|^)\|\s*\*?Versi[oó]n\*?\s*\|\s*Fecha\s*\|\s*Autor[\s\S]*?(?=(?:\n##?\s+[^\n]+)|\s*$)/i, '');
  return normalized.trimEnd() + '\n';
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function matchesSlug(line: string, clean: string): boolean {
  const headingText = line.replace(/^#+\s*/, '').trim();
  const slug = slugify(headingText);
  if (slug === clean || slug.includes(clean) || clean.includes(slug)) return true;
  const slugNoNums = slugify(headingText.replace(/^\d+[\.\)]\s*/, '').trim());
  return slugNoNums === clean || clean === slugNoNums;
}

function matchesHeading(content: string, clean: string): boolean {
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#') && matchesSlug(trimmed, clean)) {
      return true;
    }
  }
  return false;
}

export function validateAnchorExistence(targetContent: string, anchor: string): boolean {
  if (!anchor) return true;
  const clean = anchor.replace(/^#/, '').trim().toLowerCase();
  if (!clean || targetContent.toLowerCase().includes(clean)) return true;
  if (matchesHeading(targetContent, clean)) return true;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const anchorRegex = new RegExp(`(?:id|name)=["']${escaped}["']|\\{#${escaped}\\}`, 'i');
  return anchorRegex.test(targetContent);
}

export function computeRawSha256(content: string): string {
  return contentDigestBytes(Buffer.from(content, 'utf-8')).slice('sha256:'.length);
}

export function computeCanonicalSha256(content: string): string {
  const semantic = extractSemanticContent(content);
  return crypto.createHash('sha256').update(semantic, 'utf-8').digest('hex');
}

export function parseFrontmatterId(content: string): { id?: string; type?: string; title?: string } {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};

  const lines = match[1].split('\n');
  let id: string | undefined;
  let type: string | undefined;
  let title: string | undefined;

  for (const line of lines) {
    const parts = line.split(':');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join(':').trim().replace(/^["']|["']$/g, '');
      if (key === 'id') id = val;
      if (key === 'type') type = val;
      if (key === 'title') title = val;
    }
  }

  return { id, type, title };
}

interface CitationEntry {
  targetId: string;
  expectedDigest?: string;
  anchor?: string;
  sourceFile: string;
}

function isCitationTerminator(line: string): boolean {
  return (
    line === '---' ||
    (line.endsWith(':') &&
      !line.startsWith('- ') &&
      !line.startsWith('id:') &&
      !line.startsWith('digest:') &&
      !line.startsWith('anchor:') &&
      !line.startsWith('comment:'))
  );
}

function flushCitation(
  targetId: string | null,
  expectedDigest: string | undefined,
  anchor: string | undefined,
  sourceFile: string,
  citations: CitationEntry[]
): void {
  if (targetId) {
    citations.push({ targetId, expectedDigest, anchor, sourceFile });
  }
}

function parseDigestValue(line: string): string {
  let dig = line.split(':').slice(1).join(':').replace(/['"]/g, '').trim();
  if (dig.startsWith('sha256:')) dig = dig.substring(7);
  return dig;
}

export interface CitationParserState {
  inCitations: boolean;
  currentTarget: string | null;
  currentDigest?: string;
  currentAnchor?: string;
}

function processCitationLine(
  line: string,
  state: CitationParserState,
  sourceFile: string,
  citations: CitationEntry[]
): void {
  if (isCitationTerminator(line)) {
    state.inCitations = false;
    flushCitation(state.currentTarget, state.currentDigest, state.currentAnchor, sourceFile, citations);
    state.currentTarget = null;
    return;
  }

  if (line.startsWith('- id:')) {
    flushCitation(state.currentTarget, state.currentDigest, state.currentAnchor, sourceFile, citations);
    state.currentTarget = line.split(':')[1].replace(/['"]/g, '').trim();
    state.currentDigest = undefined;
    state.currentAnchor = undefined;
  } else if (state.currentTarget && line.startsWith('digest:')) {
    state.currentDigest = parseDigestValue(line);
  } else if (state.currentTarget && line.startsWith('anchor:')) {
    state.currentAnchor = line.split(':')[1].replace(/['"]/g, '').trim();
  }
}

export function isCodeFenceLine(trimmedLine: string): boolean {
  return trimmedLine.startsWith('```') || trimmedLine.startsWith('~~~');
}

export function extractCitations(content: string, sourceFile: string): CitationEntry[] {
  const citations: CitationEntry[] = [];
  const state: CitationParserState = { inCitations: false, currentTarget: null };
  let inCodeFence = false;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (isCodeFenceLine(line)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (!inCodeFence && line && !line.startsWith('#')) {
      if (line.startsWith('citations:')) {
        state.inCitations = true;
      } else if (state.inCitations) {
        processCitationLine(line, state, sourceFile, citations);
      }
    }
  }

  flushCitation(state.currentTarget, state.currentDigest, state.currentAnchor, sourceFile, citations);
  return citations;
}

function buildPdacDriftsSection(drifts: PdacDrift[]): string[] {
  if (drifts.length === 0) return [];
  const rows = drifts.map(
    (d) =>
      `| \`${d.sourceFile}\` | **\`${d.targetId}\`** | \`sha256:${d.expectedDigest.substring(0, 12)}...\` | \`sha256:${d.actualDigest.substring(0, 12)}...\` |`
  );
  return [
    '',
    '---',
    '',
    '## 2. Cryptographic Drifts Detected (Status: STALE)',
    '',
    '| Consumer File | Cited ID | Expected Digest in Spec | Actual Digest in Baseline |',
    '| :--- | :--- | :--- | :--- |',
    ...rows,
  ];
}

function buildPdacReportHeader(isOk: boolean, driftsCount: number, nodesCount: number): string[] {
  const verdict = isOk
    ? '✅ ALIGNED (0 Cryptographic drifts detected)'
    : `❌ DRIFT DETECTED (${driftsCount} Digest misalignments)`;
  return [
    `# 🔒 PDaC Cryptographic Matrix and Drift Detection (Anti-Drift)`,
    ``,
    `> **Evaluation Date:** ${resolveDeterministicDate().toISOString()}`,
    `> **Verdict:** ${verdict}`,
    ``,
    `---`,
    ``,
    `## 1. Canonical Baseline Nodes (${nodesCount})`,
    ``,
    `| Artifact ID | Type | Title | SHA-256 Digest (Baseline) |`,
    `| :--- | :--- | :--- | :--- |`,
  ];
}

export function generatePdacReportMarkdown(
  nodes: PdacNode[],
  drifts: PdacDrift[],
  unresolvedCount: number,
  invalidAnchors: PdacInvalidAnchor[] = []
): string {
  const isOk = drifts.length === 0 && unresolvedCount === 0 && invalidAnchors.length === 0;
  const header = buildPdacReportHeader(isOk, drifts.length, nodes.length);
  const nodeRows = nodes.map(
    (n) => `| **\`${n.id}\`** | \`${n.type}\` | ${n.title || 'Untitled'} | \`sha256:${n.digest.substring(0, 16)}...\` |`
  );

  return [...header, ...nodeRows, ...buildPdacDriftsSection(drifts)].join('\n');
}

function isPdacDeliveryDoc(relFile: string): boolean {
  return (
    (relFile.startsWith('specs/') ||
      relFile.startsWith('sdd/') ||
      relFile.startsWith('delivery/') ||
      relFile.startsWith('changes/') ||
      relFile.includes('/specs/')) &&
    !relFile.includes('.template.')
  );
}

function processPdacFile(
  file: string,
  rootDir: string,
  baselineMap: Map<string, PdacNode>,
  allCitations: CitationEntry[]
): void {
  try {
    const content = fs.readFileSync(file, 'utf-8');
    const { id, type, title } = parseFrontmatterId(content);
    const relFile = path.relative(rootDir, file).replace(/\\/g, '/');

    if (id) {
      const citations = extractCitations(content, relFile);
      const rawHex = contentDigestBytes(fs.readFileSync(file)).slice('sha256:'.length);
      baselineMap.set(id, {
        id,
        type: type || 'artifact',
        filePath: relFile,
        title,
        digest: rawHex,
        rawDigest: rawHex,
        rawContent: content,
        citations: citations.map((c) => ({
          targetId: c.targetId,
          expectedDigest: c.expectedDigest,
          anchor: c.anchor,
        })),
      });
    }

    if (isPdacDeliveryDoc(relFile)) {
      allCitations.push(...extractCitations(content, relFile));
    }
  } catch {
    // Ignore unparseable files
  }
}

function scanPdacWorkspace(
  rootDir: string
): { baselineMap: Map<string, PdacNode>; allCitations: CitationEntry[] } {
  const allMdFiles = walkMdFiles(rootDir);
  const baselineMap = new Map<string, PdacNode>();
  const allCitations: CitationEntry[] = [];
  for (const file of allMdFiles) {
    processPdacFile(file, rootDir, baselineMap, allCitations);
  }
  return { baselineMap, allCitations };
}

function checkAnchor(
  citation: CitationEntry,
  targetNode: PdacNode,
  invalidAnchors: PdacInvalidAnchor[]
): void {
  if (citation.anchor && targetNode.rawContent) {
    if (!validateAnchorExistence(targetNode.rawContent, citation.anchor)) {
      invalidAnchors.push({
        sourceFile: citation.sourceFile,
        targetId: citation.targetId,
        anchor: citation.anchor,
        reason: `Anchor '${citation.anchor}' not found in target artifact '${citation.targetId}' (${targetNode.filePath})`,
      });
    }
  }
}

function checkDigest(
  citation: CitationEntry,
  targetNode: PdacNode,
  drifts: PdacDrift[]
): void {
  if (!citation.expectedDigest) return;
  const matches =
    citation.expectedDigest === targetNode.digest ||
    (targetNode.rawDigest !== undefined && citation.expectedDigest === targetNode.rawDigest);
  if (!matches) {
    drifts.push({
      sourceId: citation.sourceFile,
      targetId: citation.targetId,
      sourceFile: citation.sourceFile,
      expectedDigest: citation.expectedDigest,
      actualDigest: targetNode.digest,
    });
  }
}

function computePdacDrifts(
  allCitations: CitationEntry[],
  baselineMap: Map<string, PdacNode>
): {
  drifts: PdacDrift[];
  unresolvedCount: number;
  unresolvedCitations: PdacUnresolvedCitation[];
  invalidAnchors: PdacInvalidAnchor[];
} {
  const drifts: PdacDrift[] = [];
  const unresolvedCitations: PdacUnresolvedCitation[] = [];
  const invalidAnchors: PdacInvalidAnchor[] = [];
  let unresolvedCount = 0;

  for (const citation of allCitations) {
    const targetNode = baselineMap.get(citation.targetId);
    if (!targetNode) {
      unresolvedCount++;
      unresolvedCitations.push({
        sourceFile: citation.sourceFile,
        targetId: citation.targetId,
      });
      continue;
    }

    checkAnchor(citation, targetNode, invalidAnchors);
    checkDigest(citation, targetNode, drifts);
  }

  return { drifts, unresolvedCount, unresolvedCitations, invalidAnchors };
}

export function verifyPdacGraph(options: PdacGraphOptions = {}): PdacGraphResult {
  const rootDir = options.rootDir || process.cwd();
  const { baselineMap, allCitations } = scanPdacWorkspace(rootDir);
  const { drifts, unresolvedCount, unresolvedCitations, invalidAnchors } = computePdacDrifts(allCitations, baselineMap);
  const nodes = Array.from(baselineMap.values());
  const reportMarkdown = generatePdacReportMarkdown(nodes, drifts, unresolvedCount, invalidAnchors);

  const ratchet = evaluatePdacV5Ratchet({ rootDir });
  const model = verifyPdacModel({ rootDir });
  const policies = validateAisdlcPolicies({ rootDir });

  return {
    success:
      drifts.length === 0 &&
      unresolvedCount === 0 &&
      invalidAnchors.length === 0 &&
      ratchet.valid &&
      model.success &&
      policies.success,
    totalNodes: nodes.length,
    totalEdges: allCitations.length,
    drifts,
    unresolvedCount,
    unresolvedCitations,
    invalidAnchors,
    reportMarkdown,
  };
}

function formatReplacementDigestLine(rawLine: string, targetDigest: string, hadShaPrefix: boolean): string {
  const indent = rawLine.match(/^\s*/)?.[0] || '    ';
  const prefix = hadShaPrefix ? 'sha256:' : '';
  const val = `${prefix}${targetDigest}`;
  const hasQuotes = rawLine.includes('"') || rawLine.includes("'");
  return hasQuotes ? `${indent}digest: "${val}"` : `${indent}digest: ${val}`;
}

function tryUpdateDigestLine(
  rawLine: string,
  trimmed: string,
  currentTarget: string,
  targetNode: PdacNode,
  sourceFile: string,
  details: PdacSyncDetail[]
): { newLine: string; changed: boolean } {
  let currentDig = trimmed.split(':').slice(1).join(':').replace(/['"]/g, '').trim();
  const hadShaPrefix = currentDig.startsWith('sha256:');
  if (hadShaPrefix) currentDig = currentDig.substring(7);

  if (currentDig === targetNode.digest) {
    return { newLine: rawLine, changed: false };
  }

  details.push({
    sourceFile,
    targetId: currentTarget,
    previousDigest: currentDig,
    newDigest: targetNode.digest,
  });

  return {
    newLine: formatReplacementDigestLine(rawLine, targetNode.digest, hadShaPrefix),
    changed: true,
  };
}

export interface ContentUpdateState {
  inCitations: boolean;
  currentTarget: string | null;
  inCodeFence: boolean;
}

function tryUpdateCitationDigest(
  rawLine: string,
  trimmed: string,
  currentTarget: string | null,
  baselineMap: Map<string, PdacNode>,
  sourceFile: string,
  details: PdacSyncDetail[]
): { line: string; changed: boolean } | null {
  if (!currentTarget || !trimmed.startsWith('digest:')) return null;
  const targetNode = baselineMap.get(currentTarget);
  if (!targetNode) return null;
  const update = tryUpdateDigestLine(rawLine, trimmed, currentTarget, targetNode, sourceFile, details);
  return { line: update.newLine, changed: update.changed };
}

export function processCitationBlockLine(
  rawLine: string,
  trimmed: string,
  state: ContentUpdateState,
  baselineMap: Map<string, PdacNode>,
  sourceFile: string,
  details: PdacSyncDetail[]
): { line: string; changed: boolean } {
  if (isCitationTerminator(trimmed)) {
    state.inCitations = false;
    state.currentTarget = null;
    return { line: rawLine, changed: false };
  }
  if (trimmed.startsWith('- id:')) {
    state.currentTarget = trimmed.split(':')[1].replace(/['"]/g, '').trim();
    return { line: rawLine, changed: false };
  }
  return (
    tryUpdateCitationDigest(rawLine, trimmed, state.currentTarget, baselineMap, sourceFile, details) ?? {
      line: rawLine,
      changed: false,
    }
  );
}

function processContentLine(
  rawLine: string,
  state: ContentUpdateState,
  baselineMap: Map<string, PdacNode>,
  sourceFile: string,
  details: PdacSyncDetail[]
): { line: string; changed: boolean } {
  const trimmed = rawLine.trim();
  if (isCodeFenceLine(trimmed)) {
    state.inCodeFence = !state.inCodeFence;
    return { line: rawLine, changed: false };
  }
  if (state.inCodeFence) return { line: rawLine, changed: false };
  if (trimmed.startsWith('citations:')) {
    state.inCitations = true;
    return { line: rawLine, changed: false };
  }
  if (!state.inCitations) {
    return { line: rawLine, changed: false };
  }
  return processCitationBlockLine(rawLine, trimmed, state, baselineMap, sourceFile, details);
}

export function updateCitationsInContent(
  content: string,
  baselineMap: Map<string, PdacNode>,
  sourceFile: string,
  details: PdacSyncDetail[]
): { updatedContent: string; changed: boolean } {
  const state: ContentUpdateState = { inCitations: false, currentTarget: null, inCodeFence: false };
  let anyChanged = false;
  const newLines: string[] = [];

  for (const rawLine of content.split(/\r?\n/)) {
    const { line, changed } = processContentLine(rawLine, state, baselineMap, sourceFile, details);
    if (changed) anyChanged = true;
    newLines.push(line);
  }

  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  return { updatedContent: newLines.join(eol), changed: anyChanged };
}

function collectHandoffYamlFiles(rootDir: string): string[] {
  const handoffCandidates: string[] = [];
  const searchParents = [
    path.join(rootDir, 'specs', 'changes', 'active'),
    path.join(rootDir, 'specs', 'changes', 'completed'),
  ];
  for (const sub of searchParents) {
    if (!fs.existsSync(sub)) continue;
    for (const entry of fs.readdirSync(sub, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const hf = path.join(sub, entry.name, 'handoff.yaml');
        if (fs.existsSync(hf)) handoffCandidates.push(hf);
      }
    }
  }
  return handoffCandidates;
}

function collectCandidateFilesForSync(rootDir: string, targetPath?: string): string[] {
  if (targetPath) {
    const fullTarget = path.isAbsolute(targetPath) ? targetPath : path.join(rootDir, targetPath);
    if (!fs.existsSync(fullTarget)) return [];
    if (!fs.statSync(fullTarget).isDirectory()) return [fullTarget];
    const mdFiles = walkMdFiles(fullTarget);
    const handoffFile = path.join(fullTarget, 'handoff.yaml');
    return fs.existsSync(handoffFile) ? [...mdFiles, handoffFile] : mdFiles;
  }
  const mdCandidates = walkMdFiles(rootDir).filter((f) => {
    const relFile = path.relative(rootDir, f).replace(/\\/g, '/');
    return isPdacDeliveryDoc(relFile);
  });
  return [...mdCandidates, ...collectHandoffYamlFiles(rootDir)];
}

function syncSingleFile(
  file: string,
  rootDir: string,
  baselineMap: Map<string, PdacNode>,
  details: PdacSyncDetail[]
): string | null {
  try {
    const content = fs.readFileSync(file, 'utf-8');
    const relFile = path.relative(rootDir, file).replace(/\\/g, '/');
    const { updatedContent, changed } = updateCitationsInContent(content, baselineMap, relFile, details);
    if (changed) {
      fs.writeFileSync(file, updatedContent, 'utf-8');
      return relFile;
    }
  } catch {
    // Ignore unreadable or unwritable files
  }
  return null;
}

export function syncPdacDigests(options: PdacSyncOptions = {}): PdacSyncResult {
  const rootDir = options.rootDir || process.cwd();
  const { baselineMap } = scanPdacWorkspace(rootDir);
  const candidateFiles = collectCandidateFilesForSync(rootDir, options.targetPath);
  const details: PdacSyncDetail[] = [];
  const updatedFiles: string[] = [];

  for (const file of candidateFiles) {
    const updated = syncSingleFile(file, rootDir, baselineMap, details);
    if (updated) updatedFiles.push(updated);
  }

  return {
    success: true,
    syncedCount: details.length,
    updatedFiles,
    details,
  };
}

export interface PdacReciteOptions {
  rootDir?: string;
  targetPath?: string;
  dryRun?: boolean;
}

export interface PdacReciteResult extends PdacSyncResult {
  exitCode: number;
  branch?: string;
  error?: string;
}

export function checkReciteBranchGuard(rootDir: string): { allowed: boolean; branch?: string; error?: string } {
  try {
    const branch = execFileSync('git', ['symbolic-ref', '--short', 'HEAD'], {
      cwd: rootDir,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (!branch || branch === 'HEAD') {
      return { allowed: false, error: 'Refusing recite on detached or unknown HEAD.' };
    }
    if (branch === 'main' || branch === 'master' || branch.startsWith('release/')) {
      return { allowed: false, branch, error: `Refusing recite on protected branch '${branch}'.` };
    }
    return { allowed: true, branch };
  } catch {
    return { allowed: false, error: 'Refusing recite: unable to determine git branch (detached HEAD or non-git directory).' };
  }
}

export function resolveJailedReciteTarget(rootDir: string, targetPath?: string): string | undefined {
  if (!targetPath) return undefined;
  validateRawInputs(rootDir, targetPath);
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, targetPath);
  checkSiblingAndEscape(resolvedRoot, resolvedTarget);
  const realRoot = resolveRealRoot(resolvedRoot);
  checkSymlinkEscapesRealRoot(realRoot, resolvedTarget);
  return resolvedTarget;
}

/**
 * Explicitly refreshes PDaC citation digests on non-protected branches with fs-jail confinement.
 */
export function recitePdacCitations(options: PdacReciteOptions = {}): PdacReciteResult {
  const rootDir = options.rootDir || process.cwd();
  const guard = checkReciteBranchGuard(rootDir);
  if (!guard.allowed) {
    return { success: false, exitCode: 1, syncedCount: 0, updatedFiles: [], details: [], branch: guard.branch, error: guard.error };
  }
  const jailedTarget = resolveJailedReciteTarget(rootDir, options.targetPath);
  const { baselineMap } = scanPdacWorkspace(rootDir);
  const candidateFiles = collectCandidateFilesForSync(rootDir, jailedTarget);
  const details: PdacSyncDetail[] = [];
  const updatedFiles: string[] = [];

  for (const file of candidateFiles) {
    const content = fs.readFileSync(file, 'utf-8');
    const relFile = path.relative(rootDir, file).replace(/\\/g, '/');
    const { updatedContent, changed } = updateCitationsInContent(content, baselineMap, relFile, details);
    if (changed) {
      if (!options.dryRun) fs.writeFileSync(file, updatedContent, 'utf-8');
      updatedFiles.push(relFile);
    }
  }
  return { success: true, exitCode: 0, syncedCount: details.length, updatedFiles, details, branch: guard.branch };
}
