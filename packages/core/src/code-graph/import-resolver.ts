/**
 * @aisdlc/core — Multi-Language In-Memory Code Graph Import Resolver
 * Cites: FR-066-MULTILANG-GRAPH-RESOLUTION-001, SEC-REQ-065-CODE-GRAPH-FS-JAIL-001
 */

import * as fs from 'fs';
import * as path from 'path';
import { assertConfinedPath } from './cache/fs-code-graph-cache.js';
import type { CodeGraphEdge, CodeGraphNode } from './types.js';

export interface GraphLookupIndex {
  readonly csFilesByDir: ReadonlyMap<string, readonly string[]>;
  readonly csDirsSorted: readonly string[];
  readonly nodesByExportedSymbol: ReadonlyMap<string, readonly string[]>;
  readonly razorByBasename: ReadonlyMap<string, readonly string[]>;
}

export interface ResolverContext {
  readonly goModulePrefix?: string;
  readonly tsConfigPaths?: Record<string, string[]>;
  readonly lookupIndex?: GraphLookupIndex;
  readonly sourceIdentifiers?: ReadonlyMap<string, ReadonlySet<string>>;
}

const MAX_MANIFEST_BYTES = 2 * 1024 * 1024;
const MAX_FALLBACK_NAMESPACE_TARGETS = 8;
const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const TS_JS_EXTENSIONS = ['', '.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];
const CPP_EXTS = new Set(['.c', '.cpp', '.cc', '.cxx', '.h', '.hpp', '.hh']);
const DOTNET_EXTS = new Set(['.cs', '.razor', '.cshtml']);
const RAZOR_EXTS = new Set(['.razor', '.cshtml']);
const IDENTIFIER_TOKEN_REGEX = /[A-Za-z_][A-Za-z0-9_]*/g;

export function sanitizeRelativeCandidate(rawPath: string): string | null {
  if (!rawPath || rawPath.includes('\0')) return null;
  const norm = rawPath.replace(/\\/g, '/');
  if (norm.startsWith('/') || /^[A-Za-z]:/.test(norm)) return null;
  if (norm === '..' || norm.startsWith('../') || norm.includes('/../') || norm.endsWith('/..')) {
    return null;
  }
  return norm;
}

export function inferEdgeKind(language: string, isReexport: boolean): CodeGraphEdge['kind'] {
  if (isReexport) return 're-export';
  if (language === 'c' || language === 'cpp') return 'include';
  return 'import';
}

export function readConfinedManifest(repoRoot: string, relPath: string): string | null {
  try {
    const confined = assertConfinedPath(repoRoot, relPath);
    if (!fs.existsSync(confined)) return null;
    const stat = fs.statSync(confined);
    if (!stat.isFile() || stat.size > MAX_MANIFEST_BYTES) return null;
    return fs.readFileSync(confined, 'utf-8');
  } catch {
    return null;
  }
}

export function parseGoModPrefix(content: string): string | undefined {
  for (const line of content.split('\n')) {
    const match = line.trim().match(/^module\s+([^\s]+)/);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

export function normalizeAliasTargets(rawVal: unknown, baseUrl: string | null): string[] {
  if (!Array.isArray(rawVal)) return [];
  const prefix = baseUrl && baseUrl !== '.' ? `${baseUrl}/` : '';
  return rawVal
    .filter((item): item is string => typeof item === 'string')
    .map((item) => `${prefix}${item.replace(/^\.\//, '')}`);
}

export function parseTsConfigPaths(content: string): Record<string, string[]> | undefined {
  try {
    const parsed = JSON.parse(content) as { compilerOptions?: { paths?: unknown; baseUrl?: unknown } };
    const rawPaths = parsed?.compilerOptions?.paths;
    if (!rawPaths || typeof rawPaths !== 'object' || Array.isArray(rawPaths)) return undefined;
    const safePaths = Object.create(null) as Record<string, string[]>;
    const rawBase = parsed.compilerOptions?.baseUrl;
    const baseUrl = typeof rawBase === 'string' ? sanitizeRelativeCandidate(rawBase.replace(/^\.\//, '')) : null;
    for (const key of Object.keys(rawPaths)) {
      if (FORBIDDEN_PROTO_KEYS.has(key) || !Object.hasOwn(rawPaths, key)) continue;
      const targets = normalizeAliasTargets((rawPaths as Record<string, unknown>)[key], baseUrl);
      if (targets.length > 0) safePaths[key] = targets;
    }
    return safePaths;
  } catch {
    return undefined;
  }
}

export function loadResolverManifests(repoRoot: string): ResolverContext {
  const goMod = readConfinedManifest(repoRoot, 'go.mod');
  const tsCfg = readConfinedManifest(repoRoot, 'tsconfig.json');
  return {
    goModulePrefix: goMod ? parseGoModPrefix(goMod) : undefined,
    tsConfigPaths: tsCfg ? parseTsConfigPaths(tsCfg) : undefined,
  };
}

export function matchTsCandidate(candidate: string, nodes: Record<string, CodeGraphNode>): string | null {
  const safe = sanitizeRelativeCandidate(candidate.replace(/^\.\//, ''));
  if (!safe) return null;
  const safeNorm = sanitizeRelativeCandidate(path.posix.normalize(safe));
  if (!safeNorm) return null;
  const stripped = safeNorm.replace(/\.(js|jsx|mjs|cjs|mts|cts)$/i, '');
  for (const base of [safeNorm, stripped]) {
    for (const ext of TS_JS_EXTENSIONS) {
      if (Object.hasOwn(nodes, `${base}${ext}`)) return `${base}${ext}`;
      if (ext && Object.hasOwn(nodes, `${base}/index${ext}`)) return `${base}/index${ext}`;
    }
  }
  return null;
}

export function matchAliasPattern(
  pattern: string,
  specifier: string,
  targets: readonly string[],
  nodes: Record<string, CodeGraphNode>
): string | null {
  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, -1);
    if (!specifier.startsWith(prefix)) return null;
    const rest = specifier.slice(prefix.length);
    for (const t of targets) {
      const mapped = t.endsWith('/*') ? `${t.slice(0, -1)}${rest}` : t;
      const matched = matchTsCandidate(mapped, nodes);
      if (matched) return matched;
    }
    return null;
  }
  if (pattern !== specifier) return null;
  for (const t of targets) {
    const matched = matchTsCandidate(t, nodes);
    if (matched) return matched;
  }
  return null;
}

export function resolveTsAlias(
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  tsConfigPaths: Record<string, string[]>
): string | null {
  for (const pattern of Object.keys(tsConfigPaths)) {
    if (FORBIDDEN_PROTO_KEYS.has(pattern) || !Object.hasOwn(tsConfigPaths, pattern)) continue;
    const targets = tsConfigPaths[pattern];
    if (!Array.isArray(targets)) continue;
    const matched = matchAliasPattern(pattern, specifier, targets, nodes);
    if (matched) return matched;
  }
  return null;
}

export function resolveTsJsImport(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  tsConfigPaths?: Record<string, string[]>
): string | null {
  if (!specifier || specifier.includes('\0')) return null;
  const normSpec = specifier.replace(/\\/g, '/');
  if (normSpec.startsWith('/') || /^[A-Za-z]:/.test(normSpec)) return null;
  if (normSpec.startsWith('.')) {
    const fromDir = path.posix.dirname(fromPath);
    const joined = path.posix.join(fromDir === '.' ? '' : fromDir, normSpec);
    return matchTsCandidate(joined, nodes);
  }
  const safeSpec = sanitizeRelativeCandidate(normSpec);
  if (!safeSpec) return null;
  if (tsConfigPaths) {
    const aliased = resolveTsAlias(safeSpec, nodes, tsConfigPaths);
    if (aliased) return aliased;
  }
  return matchTsCandidate(safeSpec, nodes);
}

export function matchPythonCandidates(base: string, nodes: Record<string, CodeGraphNode>): string | null {
  const safe = sanitizeRelativeCandidate(base);
  if (!safe) return null;
  for (const candidate of [`${safe}.py`, `${safe}.pyi`, `${safe}/__init__.py`, `${safe}/__init__.pyi`]) {
    if (Object.hasOwn(nodes, candidate)) return candidate;
  }
  return null;
}

export function resolveRelativePythonImport(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>
): string | null {
  let dots = 0;
  while (dots < specifier.length && specifier[dots] === '.') dots++;
  const remainder = specifier.slice(dots).replace(/\./g, '/');
  const dir = path.posix.dirname(fromPath);
  const segments = dir === '.' ? [] : dir.split('/');
  if (dots - 1 > segments.length) return null;
  const baseSegments = segments.slice(0, segments.length - (dots - 1));
  const fullPath = remainder ? [...baseSegments, remainder].join('/') : baseSegments.join('/');
  return fullPath ? matchPythonCandidates(fullPath, nodes) : null;
}

export function resolvePythonImport(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>
): string | null {
  if (!specifier || specifier.includes('\0') || specifier.includes('/') || specifier.includes('\\') || /^[A-Za-z]:/.test(specifier)) {
    return null;
  }
  if (!specifier.startsWith('.')) return matchPythonCandidates(specifier.replace(/\./g, '/'), nodes);
  return resolveRelativePythonImport(fromPath, specifier, nodes);
}

export function resolveGoImport(
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  goModulePrefix?: string
): string | null {
  if (!goModulePrefix || !specifier.startsWith(goModulePrefix)) return null;
  const suffix = specifier.slice(goModulePrefix.length).replace(/^\/+/, '');
  const targetDir = suffix === '' ? '.' : sanitizeRelativeCandidate(suffix);
  if (!targetDir) return null;
  for (const key of Object.keys(nodes).sort()) {
    if (key.endsWith('.go') && !key.endsWith('_test.go') && path.posix.dirname(key) === targetDir) {
      return key;
    }
  }
  return null;
}

export function findRustCrateSrcDir(fromPath: string, nodes: Record<string, CodeGraphNode>): string {
  let cursor = path.posix.dirname(fromPath);
  while (true) {
    const prefix = cursor === '.' ? '' : `${cursor}/`;
    if (Object.hasOwn(nodes, `${prefix}lib.rs`) || Object.hasOwn(nodes, `${prefix}main.rs`)) return cursor;
    if (cursor === '.' || !cursor.includes('/')) break;
    cursor = path.posix.dirname(cursor);
  }
  return path.posix.dirname(fromPath);
}

export function matchRustModuleParts(
  baseDir: string,
  parts: readonly string[],
  nodes: Record<string, CodeGraphNode>
): string | null {
  const dirPrefix = baseDir === '.' ? '' : `${baseDir}/`;
  for (let len = parts.length; len >= 1; len--) {
    const rel = sanitizeRelativeCandidate(parts.slice(0, len).join('/'));
    if (!rel) continue;
    for (const candidate of [`${dirPrefix}${rel}.rs`, `${dirPrefix}${rel}/mod.rs`]) {
      if (Object.hasOwn(nodes, candidate)) return candidate;
    }
  }
  return null;
}

export function resolveRustImport(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>
): string | null {
  if (!specifier || specifier.includes('\0')) return null;
  const fromDir = path.posix.dirname(fromPath);
  if (specifier.startsWith('mod::')) return matchRustModuleParts(fromDir, [specifier.slice(5)], nodes);
  if (specifier.startsWith('crate::')) {
    return matchRustModuleParts(findRustCrateSrcDir(fromPath, nodes), specifier.slice(7).split('::'), nodes);
  }
  if (specifier.startsWith('super::')) {
    const parentDir = path.posix.basename(fromPath) === 'mod.rs' ? path.posix.dirname(fromDir) : fromDir;
    return matchRustModuleParts(parentDir, specifier.slice(7).split('::'), nodes);
  }
  if (specifier.startsWith('self::')) return matchRustModuleParts(fromDir, specifier.slice(6).split('::'), nodes);
  return null;
}

export function resolveCppInclude(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>
): string | null {
  const preCheck = specifier.replace(/\\/g, '/');
  if (!preCheck || preCheck.includes('\0') || preCheck.startsWith('/') || /^[A-Za-z]:/.test(preCheck)) {
    return null;
  }
  const fromDir = path.posix.dirname(fromPath);
  const joined = sanitizeRelativeCandidate(path.posix.join(fromDir === '.' ? '' : fromDir, preCheck));
  if (joined && Object.hasOwn(nodes, joined)) return joined;
  const direct = sanitizeRelativeCandidate(preCheck);
  return direct && Object.hasOwn(nodes, direct) ? direct : null;
}

export function resolveJavaImport(specifier: string, nodes: Record<string, CodeGraphNode>): string | null {
  const safe = sanitizeRelativeCandidate(specifier);
  if (!safe || safe.includes('/')) return null;
  const relSuffix = `${safe.replace(/\./g, '/')}.java`;
  for (const key of Object.keys(nodes).sort()) {
    if (key === relSuffix || key.endsWith(`/${relSuffix}`)) return key;
  }
  return null;
}

export function resolveCsharpUsing(specifier: string, nodes: Record<string, CodeGraphNode>): string | null {
  const safe = sanitizeRelativeCandidate(specifier);
  if (!safe || safe.includes('/')) return null;
  const segments = safe.split('.').filter(Boolean);
  if (segments.length === 0) return null;
  const csKeys = Object.keys(nodes).filter((k) => k.endsWith('.cs')).sort();
  for (let start = 0; start < segments.length; start++) {
    const suffix = segments.slice(start).join('/');
    for (const key of csKeys) {
      const dir = path.posix.dirname(key);
      if (dir === suffix || dir.endsWith(`/${suffix}`)) return key;
    }
  }
  return null;
}

export function pushMapEntry(map: Map<string, string[]>, key: string, value: string): void {
  const existing = map.get(key);
  if (existing) existing.push(value);
  else map.set(key, [value]);
}

export function indexSingleNode(
  key: string,
  node: CodeGraphNode,
  csFilesByDir: Map<string, string[]>,
  nodesByExportedSymbol: Map<string, string[]>,
  razorByBasename: Map<string, string[]>
): void {
  const ext = path.posix.extname(key).toLowerCase();
  if (ext === '.cs') pushMapEntry(csFilesByDir, path.posix.dirname(key), key);
  if (RAZOR_EXTS.has(ext)) pushMapEntry(razorByBasename, path.posix.basename(key, ext), key);
  if (!DOTNET_EXTS.has(ext)) return;
  for (const sym of node.symbols) {
    if (sym.exported && sym.name) pushMapEntry(nodesByExportedSymbol, sym.name, key);
  }
}

export function buildGraphLookupIndex(nodes: Record<string, CodeGraphNode>): GraphLookupIndex {
  const csFilesByDir = new Map<string, string[]>();
  const nodesByExportedSymbol = new Map<string, string[]>();
  const razorByBasename = new Map<string, string[]>();
  for (const key of Object.keys(nodes).sort()) {
    indexSingleNode(key, nodes[key], csFilesByDir, nodesByExportedSymbol, razorByBasename);
  }
  return {
    csFilesByDir,
    csDirsSorted: [...csFilesByDir.keys()].sort(),
    nodesByExportedSymbol,
    razorByBasename,
  };
}

export function extractIdentifierTokens(content: string): ReadonlySet<string> {
  const tokens = new Set<string>();
  IDENTIFIER_TOKEN_REGEX.lastIndex = 0;
  let match = IDENTIFIER_TOKEN_REGEX.exec(content);
  while (match) {
    tokens.add(match[0]);
    match = IDENTIFIER_TOKEN_REGEX.exec(content);
  }
  return tokens;
}

export function collectCsFilesMatchingSuffix(
  fromPath: string,
  suffix: string,
  index: GraphLookupIndex
): string[] {
  const matched: string[] = [];
  for (const dir of index.csDirsSorted) {
    if (dir !== suffix && !dir.endsWith(`/${suffix}`)) continue;
    for (const key of index.csFilesByDir.get(dir) ?? []) {
      if (key !== fromPath) matched.push(key);
    }
  }
  return matched;
}

export function collectCsharpNamespaceCandidates(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  lookupIndex?: GraphLookupIndex
): string[] {
  const safe = sanitizeRelativeCandidate(specifier);
  if (!safe || safe.includes('/')) return [];
  const segments = safe.split('.').filter(Boolean);
  if (segments.length === 0) return [];
  const index = lookupIndex ?? buildGraphLookupIndex(nodes);
  for (let start = 0; start < segments.length; start++) {
    const matched = collectCsFilesMatchingSuffix(fromPath, segments.slice(start).join('/'), index);
    if (matched.length > 0) return matched;
  }
  return [];
}

export function filterCandidatesByExportedSymbols(
  candidates: readonly string[],
  nodes: Record<string, CodeGraphNode>,
  sourceIds: ReadonlySet<string> | undefined
): string[] {
  if (sourceIds && sourceIds.size > 0) {
    const referenced = candidates.filter((key) =>
      nodes[key]?.symbols.some((sym) => sym.exported && sourceIds.has(sym.name))
    );
    if (referenced.length > 0) return referenced;
  }
  return candidates.slice(0, MAX_FALLBACK_NAMESPACE_TARGETS);
}

export function resolveCsharpUsingTargets(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  context?: ResolverContext
): string[] {
  const candidates = collectCsharpNamespaceCandidates(fromPath, specifier, nodes, context?.lookupIndex);
  if (candidates.length === 0) return [];
  return filterCandidatesByExportedSymbols(candidates, nodes, context?.sourceIdentifiers?.get(fromPath));
}

export function resolveSameNamespaceCsharpTargets(
  fromPath: string,
  nodes: Record<string, CodeGraphNode>,
  context?: ResolverContext
): string[] {
  const sourceIds = context?.sourceIdentifiers?.get(fromPath);
  if (!sourceIds || sourceIds.size === 0) return [];
  const index = context?.lookupIndex ?? buildGraphLookupIndex(nodes);
  const siblings = index.csFilesByDir.get(path.posix.dirname(fromPath)) ?? [];
  return siblings.filter(
    (key) => key !== fromPath && nodes[key]?.symbols.some((sym) => sym.exported && sourceIds.has(sym.name))
  );
}

export function addNonSelfTargets(results: Set<string>, items: readonly string[] | undefined, fromPath: string): void {
  if (!items) return;
  for (const item of items) {
    if (item !== fromPath) results.add(item);
  }
}

export function resolveRazorReferenceTargets(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  context?: ResolverContext
): string[] {
  const safe = sanitizeRelativeCandidate(specifier);
  if (!safe || safe.includes('/')) return [];
  const index = context?.lookupIndex ?? buildGraphLookupIndex(nodes);
  const results = new Set<string>();
  addNonSelfTargets(results, index.nodesByExportedSymbol.get(safe), fromPath);
  addNonSelfTargets(results, index.razorByBasename.get(safe), fromPath);
  if (safe.includes('.')) {
    addNonSelfTargets(results, resolveCsharpUsingTargets(fromPath, safe, nodes, context), fromPath);
  }
  return [...results];
}

const EXT_LANG_MAP: Record<string, string> = {
  '.py': 'python', '.pyi': 'python', '.go': 'go', '.rs': 'rust',
  '.java': 'java', '.cs': 'csharp', '.razor': 'razor', '.cshtml': 'razor',
};

export function detectLangFromPath(filePath: string): string {
  const ext = path.posix.extname(filePath).toLowerCase();
  if (CPP_EXTS.has(ext)) return 'cpp';
  return EXT_LANG_MAP[ext] ?? 'typescript';
}

export function dispatchLangResolver(
  lang: string,
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  context?: ResolverContext
): string | null {
  switch (lang) {
    case 'python': return resolvePythonImport(fromPath, specifier, nodes);
    case 'go': return resolveGoImport(specifier, nodes, context?.goModulePrefix);
    case 'rust': return resolveRustImport(fromPath, specifier, nodes);
    case 'c':
    case 'cpp': return resolveCppInclude(fromPath, specifier, nodes);
    case 'java': return resolveJavaImport(specifier, nodes);
    case 'csharp': return resolveCsharpUsing(specifier, nodes);
    default: return resolveTsJsImport(fromPath, specifier, nodes, context?.tsConfigPaths);
  }
}

export function resolveImportTarget(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  context?: ResolverContext
): string | null {
  const preCheck = specifier.replace(/\\/g, '/');
  if (!preCheck || preCheck.includes('\0') || preCheck.startsWith('/') || /^[A-Za-z]:/.test(preCheck)) {
    return null;
  }
  const lang = nodes[fromPath]?.language ?? detectLangFromPath(fromPath);
  return dispatchLangResolver(lang, fromPath, specifier, nodes, context);
}

export function resolveImportTargets(
  fromPath: string,
  specifier: string,
  nodes: Record<string, CodeGraphNode>,
  context?: ResolverContext
): string[] {
  const preCheck = specifier.replace(/\\/g, '/');
  if (!preCheck || preCheck.includes('\0') || preCheck.startsWith('/') || /^[A-Za-z]:/.test(preCheck)) {
    return [];
  }
  const lang = nodes[fromPath]?.language ?? detectLangFromPath(fromPath);
  if (lang === 'csharp') {
    return resolveCsharpUsingTargets(fromPath, specifier, nodes, context).filter((t) => t !== fromPath);
  }
  if (lang === 'razor') {
    return resolveRazorReferenceTargets(fromPath, specifier, nodes, context).filter((t) => t !== fromPath);
  }
  const single = dispatchLangResolver(lang, fromPath, specifier, nodes, context);
  return single && single !== fromPath ? [single] : [];
}
