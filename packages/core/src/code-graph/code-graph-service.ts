/**
 * @aisdlc/core — CodeGraphService (Incremental Indexing & Bounded k-Hop BFS Traversal)
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createDefaultLanguageAdapters } from './adapters/index.js';
import { assertConfinedPath, FsCodeGraphCache, sanitizeNode } from './cache/fs-code-graph-cache.js';
import {
  buildGraphLookupIndex,
  extractIdentifierTokens,
  inferEdgeKind,
  loadResolverManifests,
  resolveImportTarget,
  resolveImportTargets,
  resolveSameNamespaceCsharpTargets,
  type ResolverContext,
} from './import-resolver.js';
import {
  CODE_GRAPH_LIMITS,
  type CodeGraphCachePort,
  type CodeGraphDirection,
  type CodeGraphDocument,
  type CodeGraphEdge,
  type CodeGraphNode,
  type CodeGraphQueryOptions,
  type CodeGraphQueryResult,
  type CodeGraphService,
  type LanguageGraphAdapter,
} from './types.js';

const EXCLUDED_DIRS = new Set([
  '.git', 'node_modules', '.aisdlc', 'dist', 'build', 'target', '.venv', 'venv',
  'bin', 'obj', 'TestResults', 'StrykerOutput', '.backup',
]);
const EXCLUDED_EXTENSIONS = new Set(['.pem', '.key', '.p12', '.pfx', '.crt']);
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_IDENTIFIER_READ_FILES = 250;
const MAX_IDENTIFIER_READ_BYTES = 4 * 1024 * 1024;
const VALID_DIRECTIONS = new Set<CodeGraphDirection>(['both', 'out', 'in']);
const DOTNET_IDENTIFIER_EXTS = new Set(['.cs', '.razor', '.cshtml']);
const MAX_ERROR_TARGET_CHARS = 120;

function isExcludedFile(name: string): boolean {
  return name === '.env' || name.startsWith('.env.') || EXCLUDED_EXTENSIONS.has(path.extname(name).toLowerCase());
}

function detectLanguage(relPath: string): string {
  const map: Record<string, string> = {
    '.ts': 'typescript', '.tsx': 'typescript', '.mts': 'typescript', '.cts': 'typescript',
    '.js': 'javascript', '.jsx': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript',
    '.py': 'python', '.pyi': 'python', '.go': 'go', '.rs': 'rust',
    '.c': 'cpp', '.cpp': 'cpp', '.cc': 'cpp', '.cxx': 'cpp', '.h': 'cpp', '.hpp': 'cpp', '.hh': 'cpp',
    '.java': 'java', '.cs': 'csharp', '.razor': 'razor', '.cshtml': 'razor',
  };
  return map[path.extname(relPath).toLowerCase()] ?? 'unknown';
}

export function processDirEntry(
  repoRoot: string,
  currentDir: string,
  entry: fs.Dirent,
  adapters: readonly LanguageGraphAdapter[],
  results: string[]
): void {
  if (entry.isDirectory()) {
    if (!EXCLUDED_DIRS.has(entry.name)) {
      collectSourceFiles(repoRoot, path.join(currentDir, entry.name), adapters, results);
    }
    return;
  }
  if (!entry.isFile() || isExcludedFile(entry.name)) return;
  const relPath = path.relative(repoRoot, path.join(currentDir, entry.name)).replace(/\\/g, '/');
  if (adapters.some((a) => a.supports(relPath))) results.push(relPath);
}

export function collectSourceFiles(
  repoRoot: string,
  currentDir: string,
  adapters: readonly LanguageGraphAdapter[],
  results: string[]
): void {
  if (results.length >= CODE_GRAPH_LIMITS.MAX_INDEX_FILES) return;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return;
  }
  for (const entry of entries) {
    if (results.length >= CODE_GRAPH_LIMITS.MAX_INDEX_FILES) return;
    processDirEntry(repoRoot, currentDir, entry, adapters, results);
  }
}

export function validateDepth(depth: number | undefined): number {
  const resolved = depth === undefined ? CODE_GRAPH_LIMITS.DEFAULT_DEPTH : depth;
  if (!Number.isInteger(resolved) || resolved < 0 || resolved > CODE_GRAPH_LIMITS.MAX_DEPTH) {
    throw new Error(`ERR_INVALID_DEPTH: Depth '${String(depth)}' must be an integer between 0 and ${CODE_GRAPH_LIMITS.MAX_DEPTH}.`);
  }
  return resolved;
}

export function validateTargetInput(repoRoot: string, target: string): string {
  if (!target || target.includes('\0')) {
    throw new Error('ERR_PATH_TRAVERSAL_DETECTED: Empty or null-byte target rejected.');
  }
  const normalized = target.replace(/\\/g, '/').replace(/^\.\//, '');
  if (/(?:^|\/)\.\.(?:\/|$)/.test(normalized) || normalized.includes('..')) {
    throw new Error(`ERR_PATH_TRAVERSAL_DETECTED: Traversal sequence rejected in target '${target}'.`);
  }
  if (normalized.includes('/')) assertConfinedPath(repoRoot, normalized);
  return normalized;
}

export function resolveImportToNodePath(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  context?: ResolverContext
): string | null {
  return resolveImportTarget(fromPath, specifier, nodes, context);
}

export function matchCaseInsensitiveExact(doc: CodeGraphDocument, keys: readonly string[], lower: string): string[] {
  return keys.filter(
    (k) =>
      k.toLowerCase() === lower ||
      path.posix.basename(k).toLowerCase() === lower ||
      doc.nodes[k].symbols.some((s) => s.name.toLowerCase() === lower)
  );
}

export function matchBoundedSubstring(doc: CodeGraphDocument, keys: readonly string[], lower: string): string[] {
  return keys
    .filter(
      (k) =>
        k.toLowerCase().includes(lower) ||
        doc.nodes[k].symbols.some((s) => s.name.toLowerCase().includes(lower))
    )
    .slice(0, CODE_GRAPH_LIMITS.MAX_SUBSTRING_START_NODES);
}

export function resolveStartNodes(doc: CodeGraphDocument, normTarget: string): string[] {
  if (Object.hasOwn(doc.nodes, normTarget)) return [normTarget];
  const keys = Object.keys(doc.nodes).sort();
  const exactSym = keys.filter((k) => doc.nodes[k].symbols.some((s) => s.name === normTarget));
  if (exactSym.length > 0) return exactSym;
  const exactBase = keys.filter((k) => path.posix.basename(k) === normTarget);
  if (exactBase.length > 0) return exactBase;
  const lower = normTarget.toLowerCase();
  const ciExact = matchCaseInsensitiveExact(doc, keys, lower);
  if (ciExact.length > 0) return ciExact;
  return normTarget.length >= 3 ? matchBoundedSubstring(doc, keys, lower) : [];
}

export function normalizeQueryOptions(
  depthOrOptions?: number | CodeGraphQueryOptions
): { depth: number; direction: CodeGraphDirection; compact: boolean } {
  if (typeof depthOrOptions === 'number' || depthOrOptions === undefined) {
    return { depth: validateDepth(depthOrOptions), direction: 'both', compact: false };
  }
  const direction = depthOrOptions.direction ?? 'both';
  if (!VALID_DIRECTIONS.has(direction)) {
    throw new Error(`ERR_INVALID_DIRECTION: Direction '${String(direction)}' must be 'both', 'out', or 'in'.`);
  }
  return {
    depth: validateDepth(depthOrOptions.depth),
    direction,
    compact: Boolean(depthOrOptions.compact),
  };
}

export function replaceHomePrefix(rawPath: string, variant: string, caseInsensitive: boolean): string {
  if (!caseInsensitive) {
    return rawPath.startsWith(variant) ? '<HOME>' + rawPath.slice(variant.length) : rawPath.split(variant).join('<HOME>');
  }
  const lowerVariant = variant.toLowerCase();
  let result = rawPath;
  let searchFrom = 0;
  while (searchFrom < result.length) {
    const idx = result.toLowerCase().indexOf(lowerVariant, searchFrom);
    if (idx === -1) break;
    result = result.slice(0, idx) + '<HOME>' + result.slice(idx + variant.length);
    searchFrom = idx + 6;
  }
  return result;
}

export function redactHomeDir(rawPath: string): string {
  const home = os.homedir();
  if (!home || home.length <= 1) return rawPath;
  const caseInsensitive = process.platform === 'win32';
  const variants = [...new Set([home, home.replace(/\\/g, '/')])].sort((a, b) => b.length - a.length);
  let result = rawPath;
  for (const v of variants) {
    result = replaceHomePrefix(result, v, caseInsensitive);
  }
  return result;
}

export function formatTargetNotFoundError(
  target: string,
  repoRoot: string,
  indexedFileCount: number
): string {
  const safeTarget = target.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, MAX_ERROR_TARGET_CHARS);
  const resolvedRoot = path.resolve(repoRoot);
  const displayRoot = redactHomeDir(resolvedRoot);
  const hasAisdlc = fs.existsSync(path.join(resolvedRoot, '.aisdlc'));
  const base = `ERR_TARGET_NOT_FOUND: Target '${safeTarget}' was not found in code graph (root: ${displayRoot}, indexed files: ${indexedFileCount}).`;
  if (indexedFileCount === 0 || !hasAisdlc) {
    const reasons: string[] = [];
    if (indexedFileCount === 0) reasons.push('0 indexed source files');
    if (!hasAisdlc) reasons.push('no .aisdlc directory found');
    return `${base} Hint: ${reasons.join(' and ')} in resolved root. Configure the target workspace via params.root, CLI --root, AISDLC_WORKSPACE_ROOT, or MCP roots/list.`;
  }
  return base;
}

export function projectCompactNode(node: CodeGraphNode): CodeGraphNode {
  return {
    path: node.path,
    language: node.language,
    extractor: node.extractor,
    symbols: node.symbols.filter((s) => s.exported),
    imports: node.imports,
    ...(node.reexports?.length ? { reexports: node.reexports } : {}),
  };
}

export function buildSourceIdentifiersMap(
  repoRoot: string,
  doc: CodeGraphDocument,
  candidatePaths: readonly string[]
): Map<string, ReadonlySet<string>> {
  const result = new Map<string, ReadonlySet<string>>();
  let filesRead = 0;
  let totalBytes = 0;
  for (const relPath of candidatePaths) {
    if (filesRead >= MAX_IDENTIFIER_READ_FILES || totalBytes >= MAX_IDENTIFIER_READ_BYTES) break;
    if (!Object.hasOwn(doc.nodes, relPath)) continue;
    if (!DOTNET_IDENTIFIER_EXTS.has(path.posix.extname(relPath).toLowerCase())) continue;
    try {
      const confined = assertConfinedPath(repoRoot, relPath);
      const stat = fs.statSync(confined);
      if (!stat.isFile() || stat.size > MAX_FILE_BYTES || totalBytes + stat.size > MAX_IDENTIFIER_READ_BYTES) {
        continue;
      }
      result.set(relPath, extractIdentifierTokens(fs.readFileSync(confined, 'utf-8')));
      filesRead++;
      totalBytes += stat.size;
    } catch {
      // Ignore unreadable files
    }
  }
  return result;
}

export function addSpecTargets(
  doc: CodeGraphDocument,
  node: CodeGraphNode,
  specifiers: readonly string[],
  isReexport: boolean,
  context: ResolverContext | undefined,
  push: (to: string, kind: CodeGraphEdge['kind']) => void
): void {
  const kind = inferEdgeKind(node.language, isReexport);
  for (const spec of specifiers) {
    for (const target of resolveImportTargets(node.path, spec, doc.nodes, context)) {
      push(target, kind);
    }
  }
}

export function createTargetPusher(
  doc: CodeGraphDocument,
  fromPath: string,
  targets: Array<{ to: string; kind: CodeGraphEdge['kind'] }>
): (to: string, kind: CodeGraphEdge['kind']) => void {
  const seen = new Set<string>();
  return (to: string, kind: CodeGraphEdge['kind']): void => {
    if (!to || to === fromPath || !Object.hasOwn(doc.nodes, to)) return;
    const key = `${to}:${kind}`;
    if (seen.has(key)) return;
    seen.add(key);
    targets.push({ to, kind });
  };
}

export function collectOutgoingTargets(
  doc: CodeGraphDocument,
  node: CodeGraphNode,
  context?: ResolverContext
): Array<{ to: string; kind: CodeGraphEdge['kind'] }> {
  const targets: Array<{ to: string; kind: CodeGraphEdge['kind'] }> = [];
  const push = createTargetPusher(doc, node.path, targets);
  addSpecTargets(doc, node, node.imports, false, context, push);
  if (node.reexports?.length) addSpecTargets(doc, node, node.reexports, true, context, push);
  if (node.language === 'csharp') {
    for (const sibling of resolveSameNamespaceCsharpTargets(node.path, doc.nodes, context)) {
      push(sibling, 'import');
    }
  }
  return targets;
}

export function buildReverseEdgeIndex(
  doc: CodeGraphDocument,
  context?: ResolverContext
): Map<string, Array<{ from: string; kind: CodeGraphEdge['kind'] }>> {
  const reverse = new Map<string, Array<{ from: string; kind: CodeGraphEdge['kind'] }>>();
  for (const key of Object.keys(doc.nodes).sort()) {
    const node = doc.nodes[key];
    for (const edge of collectOutgoingTargets(doc, node, context)) {
      const list = reverse.get(edge.to);
      if (list) list.push({ from: node.path, kind: edge.kind });
      else reverse.set(edge.to, [{ from: node.path, kind: edge.kind }]);
    }
  }
  return reverse;
}

export interface BfsState {
  nodes: CodeGraphNode[];
  edges: CodeGraphEdge[];
  visited: Set<string>;
  edgeKeys: Set<string>;
  truncated: boolean;
  approxBytes: number;
}

export function canAddNode(state: BfsState, node: CodeGraphNode): boolean {
  if (state.nodes.length >= CODE_GRAPH_LIMITS.MAX_NODES) return false;
  return state.approxBytes + Buffer.byteLength(JSON.stringify(node), 'utf-8') <= CODE_GRAPH_LIMITS.MAX_PAYLOAD_BYTES;
}

export function initBfsQueue(doc: CodeGraphDocument, startNodes: readonly string[], visited: Set<string>) {
  const queue: Array<{ path: string; hop: number }> = [];
  for (const s of startNodes) {
    if (!visited.has(s) && Object.hasOwn(doc.nodes, s)) {
      visited.add(s);
      queue.push({ path: s, hop: 0 });
    }
  }
  return queue;
}

export function addEdgeIfMissing(
  from: string,
  to: string,
  state: BfsState,
  kind: CodeGraphEdge['kind'] = 'import'
): boolean {
  const edgeKey = `${from}->${to}:${kind}`;
  if (state.edgeKeys.has(edgeKey)) return true;
  if (state.edges.length >= CODE_GRAPH_LIMITS.MAX_EDGES) {
    state.truncated = true;
    return false;
  }
  state.edgeKeys.add(edgeKey);
  state.edges.push({ from, to, kind });
  return true;
}

export function enqueueSpecifiers(
  doc: CodeGraphDocument,
  node: CodeGraphNode,
  specifiers: readonly string[],
  isReexport: boolean,
  hop: number,
  queue: Array<{ path: string; hop: number }>,
  state: BfsState,
  context?: ResolverContext
): boolean {
  const kind = inferEdgeKind(node.language, isReexport);
  for (const spec of specifiers) {
    for (const targetPath of resolveImportTargets(node.path, spec, doc.nodes, context)) {
      if (targetPath === node.path) continue;
      if (!addEdgeIfMissing(node.path, targetPath, state, kind)) return false;
      if (!state.visited.has(targetPath)) {
        state.visited.add(targetPath);
        queue.push({ path: targetPath, hop: hop + 1 });
      }
    }
  }
  return true;
}

export function enqueueNeighbors(
  doc: CodeGraphDocument,
  node: CodeGraphNode,
  hop: number,
  queue: Array<{ path: string; hop: number }>,
  state: BfsState,
  context?: ResolverContext
): void {
  for (const edge of collectOutgoingTargets(doc, node, context)) {
    if (!addEdgeIfMissing(node.path, edge.to, state, edge.kind)) return;
    if (!state.visited.has(edge.to)) {
      state.visited.add(edge.to);
      queue.push({ path: edge.to, hop: hop + 1 });
    }
  }
}

export function enqueueIncomingNeighbors(
  nodePath: string,
  hop: number,
  queue: Array<{ path: string; hop: number }>,
  state: BfsState,
  reverseIndex: Map<string, Array<{ from: string; kind: CodeGraphEdge['kind'] }>>
): void {
  for (const edge of reverseIndex.get(nodePath) ?? []) {
    if (edge.from === nodePath) continue;
    if (!addEdgeIfMissing(edge.from, nodePath, state, edge.kind)) return;
    if (!state.visited.has(edge.from)) {
      state.visited.add(edge.from);
      queue.push({ path: edge.from, hop: hop + 1 });
    }
  }
}

export function expandHopNeighbors(
  doc: CodeGraphDocument,
  node: CodeGraphNode,
  hop: number,
  direction: CodeGraphDirection,
  queue: Array<{ path: string; hop: number }>,
  state: BfsState,
  context: ResolverContext | undefined,
  reverseIndex: Map<string, Array<{ from: string; kind: CodeGraphEdge['kind'] }>> | null
): void {
  if (direction === 'out' || direction === 'both') {
    enqueueNeighbors(doc, node, hop, queue, state, context);
  }
  if (reverseIndex) {
    enqueueIncomingNeighbors(node.path, hop, queue, state, reverseIndex);
  }
}

export function visitBfsEntry(
  doc: CodeGraphDocument,
  current: { path: string; hop: number },
  depth: number,
  direction: CodeGraphDirection,
  compact: boolean,
  queue: Array<{ path: string; hop: number }>,
  state: BfsState,
  context: ResolverContext | undefined,
  reverseIndex: Map<string, Array<{ from: string; kind: CodeGraphEdge['kind'] }>> | null
): boolean {
  const node = doc.nodes[current.path];
  const outputNode = compact && current.hop > 0 ? projectCompactNode(node) : node;
  if (!canAddNode(state, outputNode)) {
    state.truncated = true;
    return false;
  }
  state.nodes.push(outputNode);
  state.approxBytes += Buffer.byteLength(JSON.stringify(outputNode), 'utf-8');
  if (current.hop < depth) {
    expandHopNeighbors(doc, node, current.hop, direction, queue, state, context, reverseIndex);
  }
  return true;
}

export function traverseKHop(
  doc: CodeGraphDocument,
  startNodes: readonly string[],
  depth: number,
  context?: ResolverContext,
  options?: { direction?: CodeGraphDirection; compact?: boolean }
) {
  const direction = options?.direction ?? 'both';
  const compact = Boolean(options?.compact);
  const state: BfsState = { nodes: [], edges: [], visited: new Set(), edgeKeys: new Set(), truncated: false, approxBytes: 128 };
  const queue = initBfsQueue(doc, startNodes, state.visited);
  const reverseIndex =
    depth > 0 && (direction === 'in' || direction === 'both') ? buildReverseEdgeIndex(doc, context) : null;
  while (queue.length > 0) {
    const keepGoing = visitBfsEntry(doc, queue.shift()!, depth, direction, compact, queue, state, context, reverseIndex);
    if (!keepGoing) break;
  }
  return { truncated: state.truncated, nodes: state.nodes, edges: state.edges };
}

export async function extractWithAdapter(
  repoRoot: string,
  relPath: string,
  content: string,
  sha256: string,
  mtimeMs: number,
  adapters: readonly LanguageGraphAdapter[]
): Promise<CodeGraphNode | null> {
  const adapter = adapters.find((a) => a.supports(relPath));
  if (!adapter) return null;
  const extracted = await adapter.extract(repoRoot, relPath, content);
  return sanitizeNode(
    {
      path: relPath,
      language: detectLanguage(relPath),
      extractor: extracted.extractor,
      mtimeMs,
      sha256,
      symbols: extracted.symbols,
      imports: extracted.imports,
      ...(extracted.reexports?.length ? { reexports: extracted.reexports } : {}),
    },
    repoRoot
  );
}

export function buildQueryContext(
  repoRoot: string,
  doc: CodeGraphDocument,
  startNodes: readonly string[],
  depth: number,
  direction: CodeGraphDirection
): ResolverContext {
  const base = loadResolverManifests(repoRoot);
  const lookupIndex = buildGraphLookupIndex(doc.nodes);
  if (depth === 0) return { ...base, lookupIndex };
  const candidatePaths =
    direction === 'out' && depth === 1 ? startNodes : Object.keys(doc.nodes).sort();
  const sourceIdentifiers = buildSourceIdentifiersMap(repoRoot, doc, candidatePaths);
  return { ...base, lookupIndex, sourceIdentifiers };
}

export class DefaultCodeGraphService implements CodeGraphService {
  private readonly cache: CodeGraphCachePort;
  private readonly adapters: LanguageGraphAdapter[];

  constructor(options?: { cache?: CodeGraphCachePort; adapters?: LanguageGraphAdapter[] }) {
    this.cache = options?.cache ?? new FsCodeGraphCache();
    this.adapters = options?.adapters ?? createDefaultLanguageAdapters();
  }

  private async indexSingleFile(
    repoRoot: string,
    relPath: string,
    cachedNodes: Record<string, CodeGraphNode>
  ): Promise<CodeGraphNode | null> {
    const confinedPath = assertConfinedPath(repoRoot, relPath);
    const stat = fs.statSync(confinedPath);
    if (stat.size > MAX_FILE_BYTES) return null;
    const cached = Object.hasOwn(cachedNodes, relPath) ? cachedNodes[relPath] : undefined;
    if (cached && cached.mtimeMs === stat.mtimeMs) return cached;
    const content = fs.readFileSync(confinedPath, 'utf-8');
    const sha256 = crypto.createHash('sha256').update(content).digest('hex');
    if (cached && cached.sha256 === sha256) return { ...cached, mtimeMs: stat.mtimeMs };
    return extractWithAdapter(repoRoot, relPath, content, sha256, stat.mtimeMs, this.adapters);
  }

  async indexRepository(repoRoot: string): Promise<CodeGraphDocument> {
    const cachedDoc = await this.cache.load(repoRoot);
    const cachedNodes = cachedDoc?.nodes ?? (Object.create(null) as Record<string, CodeGraphNode>);
    const files: string[] = [];
    collectSourceFiles(repoRoot, path.resolve(repoRoot), this.adapters, files);
    const nextNodes = Object.create(null) as Record<string, CodeGraphNode>;
    for (const relPath of files) {
      const node = await this.indexSingleFile(repoRoot, relPath, cachedNodes);
      if (node) nextNodes[relPath] = node;
    }
    const doc: CodeGraphDocument = { version: '1.1', generatedAt: new Date().toISOString(), nodes: nextNodes };
    await this.cache.save(repoRoot, doc);
    return doc;
  }

  async query(
    repoRoot: string,
    target: string,
    depthOrOptions?: number | CodeGraphQueryOptions
  ): Promise<CodeGraphQueryResult> {
    const opts = normalizeQueryOptions(depthOrOptions);
    const normTarget = validateTargetInput(repoRoot, target);
    const doc = await this.indexRepository(repoRoot);
    const startNodes = resolveStartNodes(doc, normTarget);
    if (startNodes.length === 0) {
      throw new Error(formatTargetNotFoundError(target, repoRoot, Object.keys(doc.nodes).length));
    }
    const context = buildQueryContext(repoRoot, doc, startNodes, opts.depth, opts.direction);
    return {
      target: normTarget,
      depth: opts.depth,
      ...traverseKHop(doc, startNodes, opts.depth, context, opts),
    };
  }

  async queryMultiple(
    repoRoot: string,
    targets: readonly string[],
    depthOrOptions?: number | CodeGraphQueryOptions
  ): Promise<CodeGraphQueryResult> {
    const opts = normalizeQueryOptions(depthOrOptions);
    const doc = await this.indexRepository(repoRoot);
    const allStartNodes = targets.flatMap((t) => resolveStartNodes(doc, validateTargetInput(repoRoot, t)));
    if (allStartNodes.length === 0) {
      return { target: targets.join(','), depth: opts.depth, truncated: false, nodes: [], edges: [] };
    }
    const context = buildQueryContext(repoRoot, doc, allStartNodes, opts.depth, opts.direction);
    return {
      target: targets.join(','),
      depth: opts.depth,
      ...traverseKHop(doc, allStartNodes, opts.depth, context, opts),
    };
  }
}
