/**
 * @aisdlc/core — Fresh Disk-Only Synchronous Code Graph Builder for Architecture Boundary Fitness
 * Cites: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY,
 *        TSK-098-02
 */

import * as fs from 'fs';
import * as path from 'path';
import { getSharedProject } from '../verifiers/ast/typescript-ast.js';
import { extractPolyglotFileSync } from './adapters/polyglot-fallback-adapter.js';
import { extractTsImports, extractTsReexports, extractTsSymbols } from './adapters/typescript-graph-adapter.js';
import { sanitizeNode } from './cache/fs-code-graph-cache.js';
import {
  buildGraphLookupIndex,
  extractIdentifierTokens,
  loadResolverManifests,
  resolveImportTargets,
  resolveSameNamespaceCsharpTargets,
  type ResolverContext,
} from './import-resolver.js';
import {
  CODE_GRAPH_LIMITS,
  type AdapterExtractResult,
  type CodeGraphDocument,
  type CodeGraphNode,
} from './types.js';

const EXCLUDED_DIRS = new Set([
  '.git', 'node_modules', '.aisdlc', 'dist', 'build', 'target', '.venv', 'venv',
  'bin', 'obj', 'TestResults', 'StrykerOutput', '.backup',
]);
const TS_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts']);
const SUPPORTED_EXTS = new Set([
  ...TS_EXTS,
  '.java', '.cs', '.razor', '.cshtml', '.py', '.pyi', '.go', '.rs',
  '.c', '.cpp', '.cc', '.cxx', '.h', '.hpp', '.hh',
]);
const EXCLUDED_EXTS = new Set(['.pem', '.key', '.p12', '.pfx', '.crt']);
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const DOTNET_EXTS = new Set(['.cs', '.razor', '.cshtml']);

const LANG_BY_EXT: Record<string, string> = {
  '.ts': 'typescript', '.tsx': 'typescript', '.mts': 'typescript', '.cts': 'typescript',
  '.js': 'javascript', '.jsx': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript',
  '.py': 'python', '.pyi': 'python', '.go': 'go', '.rs': 'rust',
  '.c': 'cpp', '.cpp': 'cpp', '.cc': 'cpp', '.cxx': 'cpp', '.h': 'cpp', '.hpp': 'cpp', '.hh': 'cpp',
  '.java': 'java', '.cs': 'csharp', '.razor': 'razor', '.cshtml': 'razor',
};

export interface SyncCodeGraphBuildResult {
  readonly doc: CodeGraphDocument;
  readonly truncated: boolean;
  readonly context: ResolverContext;
}

export interface OutgoingTargetsResult {
  readonly workspaceTargets: string[];
  readonly externalSpecifiers: string[];
}

export function normalizeDrive(p: string): string {
  const norm = path.resolve(p).replace(/\\/g, '/');
  return /^[A-Z]:\//.test(norm) ? norm[0].toLowerCase() + norm.slice(1) : norm;
}

export function isConfinedRegularPath(realRootPrefix: string, fullPath: string): boolean {
  try {
    if (fs.lstatSync(fullPath).isSymbolicLink()) return false;
    const real = normalizeDrive(fs.realpathSync(fullPath));
    if (!real.startsWith(realRootPrefix)) return false;
    return !real.slice(realRootPrefix.length).split('/').includes('.git');
  } catch {
    return false;
  }
}

export function isSupportedSourceName(name: string): boolean {
  if (name === '.env' || name.startsWith('.env.')) return false;
  const ext = path.extname(name).toLowerCase();
  if (EXCLUDED_EXTS.has(ext)) return false;
  return SUPPORTED_EXTS.has(ext);
}

export function processConfinedEntry(
  repoRoot: string,
  realRootPrefix: string,
  currentDir: string,
  entry: fs.Dirent,
  files: string[],
  state: { truncated: boolean }
): void {
  if (entry.isSymbolicLink()) return;
  const full = path.join(currentDir, entry.name);
  if (entry.isDirectory()) {
    if (!EXCLUDED_DIRS.has(entry.name) && isConfinedRegularPath(realRootPrefix, full)) {
      walkConfinedSources(repoRoot, realRootPrefix, full, files, state);
    }
    return;
  }
  if (!entry.isFile() || !isSupportedSourceName(entry.name) || !isConfinedRegularPath(realRootPrefix, full)) return;
  if (files.length >= CODE_GRAPH_LIMITS.MAX_INDEX_FILES) {
    state.truncated = true;
    return;
  }
  files.push(path.relative(repoRoot, full).replace(/\\/g, '/'));
}

export function walkConfinedSources(
  repoRoot: string,
  realRootPrefix: string,
  currentDir: string,
  files: string[],
  state: { truncated: boolean }
): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return;
  }
  for (const entry of entries) {
    processConfinedEntry(repoRoot, realRootPrefix, currentDir, entry, files, state);
    if (state.truncated) return;
  }
}

export function extractTsFileSync(relPath: string, content: string): AdapterExtractResult {
  const project = getSharedProject();
  const virtualPath = `__cg_sync_${Date.now()}_${path.basename(relPath)}`;
  const sf = project.createSourceFile(virtualPath, content, { overwrite: true });
  try {
    const reexports = extractTsReexports(sf);
    return {
      symbols: extractTsSymbols(sf),
      imports: extractTsImports(sf),
      ...(reexports.length > 0 ? { reexports } : {}),
      extractor: 'typescript-ast',
    };
  } finally {
    project.removeSourceFile(sf);
  }
}

export function extractNodePayload(relPath: string, ext: string, content: string): AdapterExtractResult {
  return TS_EXTS.has(ext) ? extractTsFileSync(relPath, content) : extractPolyglotFileSync(relPath, content);
}

export function buildSingleNode(
  repoRoot: string,
  relPath: string,
  sourceIdentifiers: Map<string, ReadonlySet<string>>
): CodeGraphNode | null {
  try {
    const stat = fs.statSync(path.join(repoRoot, relPath));
    if (!stat.isFile() || stat.size > MAX_FILE_BYTES) return null;
    const content = fs.readFileSync(path.join(repoRoot, relPath), 'utf-8');
    const ext = path.extname(relPath).toLowerCase();
    if (DOTNET_EXTS.has(ext)) sourceIdentifiers.set(relPath, extractIdentifierTokens(content));
    const extracted = extractNodePayload(relPath, ext, content);
    const reexports = extracted.reexports?.length ? { reexports: extracted.reexports } : {};
    return sanitizeNode(
      { path: relPath, language: LANG_BY_EXT[ext] ?? 'unknown', extractor: extracted.extractor, mtimeMs: Math.trunc(stat.mtimeMs), symbols: extracted.symbols, imports: extracted.imports, ...reexports },
      repoRoot
    );
  } catch {
    return null;
  }
}

export function buildCodeGraphDocumentSync(repoRoot: string): SyncCodeGraphBuildResult {
  const realRoot = normalizeDrive(fs.realpathSync(repoRoot));
  const realRootPrefix = realRoot.endsWith('/') ? realRoot : `${realRoot}/`;
  const files: string[] = [];
  const state = { truncated: false };
  walkConfinedSources(repoRoot, realRootPrefix, repoRoot, files, state);

  const nodes: Record<string, CodeGraphNode> = Object.create(null);
  const sourceIdentifiers = new Map<string, ReadonlySet<string>>();
  for (const relPath of files) {
    const node = buildSingleNode(repoRoot, relPath, sourceIdentifiers);
    if (node) nodes[relPath] = node;
  }

  const manifests = loadResolverManifests(repoRoot);
  const context: ResolverContext = {
    ...manifests,
    lookupIndex: buildGraphLookupIndex(nodes),
    sourceIdentifiers,
  };
  return {
    doc: { version: '1.1', generatedAt: new Date().toISOString(), nodes },
    truncated: state.truncated,
    context,
  };
}

export function addResolvedSpecifier(
  fromPath: string,
  spec: string,
  doc: CodeGraphDocument,
  context: ResolverContext | undefined,
  workspaceSet: Set<string>,
  externalSet: Set<string>
): void {
  const resolved = resolveImportTargets(fromPath, spec, doc.nodes, context);
  if (resolved.length === 0) {
    externalSet.add(spec);
    return;
  }
  for (const target of resolved) workspaceSet.add(target);
}

export function collectOutgoingTargets(
  fromPath: string,
  doc: CodeGraphDocument,
  context?: ResolverContext
): OutgoingTargetsResult {
  const node = doc.nodes[fromPath];
  if (!node) return { workspaceTargets: [], externalSpecifiers: [] };

  const workspaceSet = new Set<string>();
  const externalSet = new Set<string>();
  for (const spec of [...node.imports, ...(node.reexports ?? [])]) {
    addResolvedSpecifier(fromPath, spec, doc, context, workspaceSet, externalSet);
  }
  if (node.language === 'csharp') {
    resolveSameNamespaceCsharpTargets(fromPath, doc.nodes, context).forEach((t) => workspaceSet.add(t));
  }
  return { workspaceTargets: [...workspaceSet].sort(), externalSpecifiers: [...externalSet].sort() };
}
