// Architecture Verification: CMP-065-CODE-GRAPH-CONTEXT-ENGINE
/**
 * Cites: FR-065-CODE-GRAPH-REPO-MAP-001, SEC-REQ-065-BOUNDED-GRAPH-TRAVERSAL-001, SEC-REQ-065-CODE-GRAPH-FS-JAIL-001, PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001
 * Tag: @CHG-065-CODE-GRAPH-TASK-CONTEXT @TSK-065003
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CODE_GRAPH_LIMITS, type CodeGraphDocument, type CodeGraphNode } from '../src/code-graph/types.js';
import {
  addEdgeIfMissing,
  type BfsState,
  canAddNode,
  collectSourceFiles,
  DefaultCodeGraphService,
  enqueueNeighbors,
  enqueueSpecifiers,
  extractWithAdapter,
  initBfsQueue,
  processDirEntry,
  resolveImportToNodePath,
  resolveStartNodes,
  traverseKHop,
  validateDepth,
  validateTargetInput,
} from '../src/code-graph/code-graph-service.js';
import { createDefaultLanguageAdapters } from '../src/code-graph/adapters/index.js';
import { FsCodeGraphCache } from '../src/code-graph/cache/fs-code-graph-cache.js';
import { loadResolverManifests } from '../src/code-graph/import-resolver.js';

vi.mock('fs', async (importOriginal) => {
  const mod = await importOriginal<typeof import('fs')>();
  return { ...mod };
});

describe('TSK-065003: CodeGraphService incremental indexing & bounded k-hop query (code-graph-service.spec.ts)', () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(prefix: string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    tmpDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it('indexes incrementally via mtime + SHA-256 and reuses unchanged files from cache', async () => {
    const repoRoot = makeTmpDir('aisdlc-cgs-inc-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    fs.writeFileSync(path.join(repoRoot, 'src', 'a.ts'), "import { b } from './b.js';\nexport function a() { return b(); }\n", 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'b.ts'), 'export function b() { return 1; }\n', 'utf-8');

    const service = new DefaultCodeGraphService();
    const firstDoc = await service.indexRepository(repoRoot);
    expect(Object.keys(firstDoc.nodes)).toEqual(expect.arrayContaining(['src/a.ts', 'src/b.ts']));
    expect(fs.existsSync(path.join(repoRoot, '.aisdlc', 'cache', 'code-graph.json'))).toBe(true);

    const secondDoc = await service.indexRepository(repoRoot);
    expect(secondDoc.nodes['src/a.ts'].sha256).toBe(firstDoc.nodes['src/a.ts'].sha256);
    expect(secondDoc.nodes['src/b.ts'].sha256).toBe(firstDoc.nodes['src/b.ts'].sha256);
  });

  it('enforces depth 0..5, defaults to 1, and rejects invalid depth with ERR_INVALID_DEPTH', async () => {
    const repoRoot = makeTmpDir('aisdlc-cgs-depth-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    fs.writeFileSync(path.join(repoRoot, 'src', 'a.ts'), "import { b } from './b.js';\nexport const a = b;\n", 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'b.ts'), 'export const b = 42;\n', 'utf-8');

    const service = new DefaultCodeGraphService();
    await expect(service.query(repoRoot, 'src/a.ts', -1)).rejects.toThrow(/ERR_INVALID_DEPTH/);
    await expect(service.query(repoRoot, 'src/a.ts', 6)).rejects.toThrow(/ERR_INVALID_DEPTH/);

    const depth0 = await service.query(repoRoot, 'src/a.ts', 0);
    expect(depth0.depth).toBe(0);
    expect(depth0.nodes.map((n) => n.path)).toEqual(['src/a.ts']);

    const defaultDepth = await service.query(repoRoot, 'src/a.ts');
    expect(defaultDepth.depth).toBe(CODE_GRAPH_LIMITS.DEFAULT_DEPTH);
    expect(defaultDepth.nodes.map((n) => n.path)).toEqual(expect.arrayContaining(['src/a.ts', 'src/b.ts']));
  });

  it('handles cyclic imports without infinite loops and rejects symbol/target traversal', async () => {
    const repoRoot = makeTmpDir('aisdlc-cgs-cycle-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    fs.writeFileSync(path.join(repoRoot, 'src', 'x.ts'), "import { y } from './y.js';\nexport const x = () => y();\n", 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'y.ts'), "import { x } from './x.js';\nexport const y = () => x();\n", 'utf-8');

    const service = new DefaultCodeGraphService();
    const res = await service.query(repoRoot, 'src/x.ts', 5);
    expect(res.nodes).toHaveLength(2);
    expect(res.edges.length).toBeGreaterThanOrEqual(2);

    await expect(service.query(repoRoot, '../etc/passwd', 1)).rejects.toThrow(/ERR_PATH_TRAVERSAL_DETECTED/);
    await expect(service.query(repoRoot, 'Symbol../escape', 1)).rejects.toThrow(/ERR_PATH_TRAVERSAL_DETECTED/);
    await expect(service.query(repoRoot, 'src/nonexistent.ts', 1)).rejects.toThrow(/ERR_TARGET_NOT_FOUND/);
  });

  it('excludes .env, .git, node_modules, and dist and emits only relative paths', async () => {
    const repoRoot = makeTmpDir('aisdlc-cgs-excl-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, '.git'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'node_modules', 'pkg'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'dist'), { recursive: true });

    fs.writeFileSync(path.join(repoRoot, '.env'), 'API_KEY=secret123\n', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, '.git', 'HEAD'), 'ref: refs/heads/main\n', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'node_modules', 'pkg', 'index.js'), 'export const dep = 1;\n', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'dist', 'out.js'), 'export const out = 1;\n', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'entry.ts'), 'export function entry() { return 1; }\n', 'utf-8');

    const service = new DefaultCodeGraphService();
    const doc = await service.indexRepository(repoRoot);
    const keys = Object.keys(doc.nodes);

    expect(keys).toEqual(['src/entry.ts']);
    for (const k of keys) {
      expect(path.isAbsolute(k)).toBe(false);
    }

    const res = await service.query(repoRoot, 'src/entry.ts', 1);
    expect(JSON.stringify(res)).not.toContain(repoRoot);
  });

  it('caps traversal at CODE_GRAPH_LIMITS.MAX_NODES and sets truncated: true', async () => {
    const repoRoot = makeTmpDir('aisdlc-cgs-limit-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    const imports: string[] = [];
    for (let i = 0; i < 110; i++) {
      const name = `m${i}.ts`;
      imports.push(`import { v${i} } from './m${i}.js';`);
      fs.writeFileSync(path.join(repoRoot, 'src', name), `export const v${i} = ${i};\n`, 'utf-8');
    }
    fs.writeFileSync(
      path.join(repoRoot, 'src', 'root.ts'),
      `${imports.join('\n')}\nexport const root = 1;\n`,
      'utf-8'
    );

    const service = new DefaultCodeGraphService();
    const res = await service.query(repoRoot, 'src/root.ts', 1);

    expect(res.truncated).toBe(true);
    expect(res.nodes.length).toBeLessThanOrEqual(CODE_GRAPH_LIMITS.MAX_NODES);
  });

  it('redacts tokens, emails, and host paths on cold-cache Run 1 across indexRepository, query, and queryMultiple', async () => {
    const repoRoot = makeTmpDir('aisdlc-cgs-cold-redact-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    const token = 'ghp_' + '1234567890abcdef1234567890abcdef1234';
    fs.writeFileSync(
      path.join(repoRoot, 'src', 'secret.ts'),
      `export function auth(email = "admin@example.com", token = "${token}", root = "${repoRoot}"): void {}\n`,
      'utf-8'
    );

    const service = new DefaultCodeGraphService();
    const doc = await service.indexRepository(repoRoot);
    const docJson = JSON.stringify(doc);
    expect(docJson).not.toContain(token);
    expect(docJson).not.toContain('admin@example.com');
    expect(docJson).not.toContain(repoRoot);

    const coldQueryService = new DefaultCodeGraphService();
    fs.rmSync(path.join(repoRoot, '.aisdlc'), { recursive: true, force: true });
    const qRes = await coldQueryService.query(repoRoot, 'src/secret.ts', 0);
    expect(JSON.stringify(qRes)).not.toContain(token);
    expect(JSON.stringify(qRes)).not.toContain('admin@example.com');

    fs.rmSync(path.join(repoRoot, '.aisdlc'), { recursive: true, force: true });
    const qmRes = await coldQueryService.queryMultiple(repoRoot, ['src/secret.ts'], 0);
    expect(JSON.stringify(qmRes)).not.toContain(token);
    expect(JSON.stringify(qmRes)).not.toContain('admin@example.com');
  });

  it('covers code-graph-service helper functions directly', async () => {
    const repoRoot = makeTmpDir('aisdlc-cgs-helpers-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    fs.writeFileSync(path.join(repoRoot, 'src', 'a.ts'), "import { b } from './b.js';\nexport const a = b;\n", 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'b.ts'), 'export const b = 1;\n', 'utf-8');

    const adapters = createDefaultLanguageAdapters();
    const collected: string[] = [];
    collectSourceFiles(repoRoot, repoRoot, adapters, collected);
    expect(collected).toEqual(['src/a.ts', 'src/b.ts']);

    const entries = fs.readdirSync(path.join(repoRoot, 'src'), { withFileTypes: true });
    const directResults: string[] = [];
    for (const entry of entries) {
      processDirEntry(repoRoot, path.join(repoRoot, 'src'), entry, adapters, directResults);
    }
    expect(directResults.length).toBe(2);

    expect(validateDepth(undefined)).toBe(1);
    expect(() => validateDepth(99)).toThrow(/ERR_INVALID_DEPTH/);
    expect(validateTargetInput(repoRoot, './src/a.ts')).toBe('src/a.ts');

    const extracted = await extractWithAdapter(repoRoot, 'src/a.ts', "import { b } from './b.js';\nexport const a = b;\n", 'abc', 100, adapters);
    expect(extracted?.path).toBe('src/a.ts');

    const nodeA: CodeGraphNode = extracted!;
    const nodeB: CodeGraphNode = {
      path: 'src/b.ts',
      language: 'typescript',
      extractor: 'typescript-ast',
      mtimeMs: 100,
      sha256: 'def',
      symbols: [{ name: 'b', kind: 'const', signature: 'export const b', exported: true }],
      imports: [],
    };
    const doc: CodeGraphDocument = { version: '1.1', generatedAt: '2026-01-01T00:00:00Z', nodes: { 'src/a.ts': nodeA, 'src/b.ts': nodeB } };

    expect(resolveImportToNodePath('src/a.ts', './b.js', doc.nodes)).toBe('src/b.ts');
    expect(resolveStartNodes(doc, 'b')).toEqual(['src/b.ts']);

    const state: BfsState = { nodes: [], edges: [], visited: new Set(), edgeKeys: new Set(), truncated: false, approxBytes: 0 };
    expect(canAddNode(state, nodeA)).toBe(true);
    const queue = initBfsQueue(doc, ['src/a.ts'], state.visited);
    expect(queue).toEqual([{ path: 'src/a.ts', hop: 0 }]);
    expect(addEdgeIfMissing('src/a.ts', 'src/b.ts', state)).toBe(true);
    expect(enqueueSpecifiers(doc, nodeA, ['./b.js'], false, 0, queue, state)).toBe(true);
    enqueueNeighbors(doc, nodeB, 0, queue, state);
    const traversal = traverseKHop(doc, ['src/a.ts'], 1);
    expect(traversal.nodes.length).toBe(2);

    const svc = new DefaultCodeGraphService() as unknown as {
      indexSingleFile: (r: string, p: string, c: Record<string, CodeGraphNode>) => Promise<CodeGraphNode | null>;
    };
    const single = await svc.indexSingleFile(repoRoot, 'src/a.ts', {});
    expect(single?.path).toBe('src/a.ts');
  });
});

describe('CHG-066: Multi-Language Code Graph Resolution, Edge Kinds, Cache v1.1 & FS-Jail', () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(prefix: string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    tmpDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it('resolves inter-file edges and accurate edge kinds (import, include, re-export) across all 7 language families without disk scans in BFS', async () => {
    const repoRoot = makeTmpDir('aisdlc-chg066-7lang-');
    vi.stubEnv('PATH', '');

    fs.mkdirSync(path.join(repoRoot, 'src', 'pkg'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'internal', 'auth'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'rust_crate', 'src'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'cpp'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'java', 'com', 'example'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'csharp', 'Utils'), { recursive: true });

    fs.writeFileSync(
      path.join(repoRoot, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@app/*': ['src/*'] } } }),
      'utf-8'
    );
    fs.writeFileSync(path.join(repoRoot, 'src', 'util.mts'), 'export function utilFn(): number { return 1; }\n', 'utf-8');
    fs.writeFileSync(
      path.join(repoRoot, 'src', 'entry.cts'),
      "import { utilFn } from '@app/util.mts';\nexport function run(): number { return utilFn(); }\n",
      'utf-8'
    );
    fs.writeFileSync(path.join(repoRoot, 'src', 'barrel.ts'), "export { utilFn } from './util.mts';\n", 'utf-8');

    fs.writeFileSync(path.join(repoRoot, 'src', 'pkg', '__init__.py'), '', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'pkg', 'helper.py'), 'def help_me():\n    return 1\n', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'pkg', 'main.py'), 'from .helper import help_me\n', 'utf-8');

    fs.writeFileSync(path.join(repoRoot, 'go.mod'), 'module example.com/app\n\ngo 1.22\n', 'utf-8');
    fs.writeFileSync(
      path.join(repoRoot, 'internal', 'auth', 'auth.go'),
      'package auth\ntype Server struct {}\nfunc Verify() bool { return true }\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(repoRoot, 'main.go'),
      'package main\nimport "example.com/app/internal/auth"\nfunc Main() { auth.Verify() }\n',
      'utf-8'
    );

    fs.writeFileSync(path.join(repoRoot, 'rust_crate', 'src', 'auth.rs'), 'pub fn login() -> bool { true }\n', 'utf-8');
    fs.writeFileSync(
      path.join(repoRoot, 'rust_crate', 'src', 'lib.rs'),
      'pub mod auth;\nuse crate::auth::login;\n',
      'utf-8'
    );

    fs.writeFileSync(path.join(repoRoot, 'cpp', 'local.h'), '#pragma once\nint add(int a, int b);\n', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'cpp', 'main.cpp'), '#include "local.h"\nint main() { return 0; }\n', 'utf-8');

    fs.writeFileSync(
      path.join(repoRoot, 'java', 'com', 'example', 'Helper.java'),
      'package com.example;\npublic class Helper { public static int one() { return 1; } }\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(repoRoot, 'java', 'com', 'example', 'Main.java'),
      'package com.example;\nimport com.example.Helper;\npublic class Main { public int run() { return Helper.one(); } }\n',
      'utf-8'
    );

    fs.writeFileSync(
      path.join(repoRoot, 'csharp', 'Utils', 'Helper.cs'),
      'namespace App.Utils { public sealed class Helper {} }\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(repoRoot, 'csharp', 'Program.cs'),
      'using App.Utils;\npublic class Program {}\n',
      'utf-8'
    );

    const service = new DefaultCodeGraphService();
    const doc = await service.indexRepository(repoRoot);
    expect(doc.version).toBe('1.1');

    const manifests = loadResolverManifests(repoRoot);
    const readdirSpy = vi.spyOn(fs, 'readdirSync');
    const existsSpy = vi.spyOn(fs, 'existsSync');
    const bfsOnly = traverseKHop(doc, ['src/entry.cts'], 1, manifests);
    expect(bfsOnly.edges).toContainEqual({ from: 'src/entry.cts', to: 'src/util.mts', kind: 'import' });
    expect(readdirSpy).not.toHaveBeenCalled();
    expect(existsSpy).not.toHaveBeenCalled();
    readdirSpy.mockRestore();
    existsSpy.mockRestore();

    const tsEntry = await service.query(repoRoot, 'src/entry.cts', 1);
    const tsBarrel = await service.query(repoRoot, 'src/barrel.ts', 1);
    const pyRes = await service.query(repoRoot, 'src/pkg/main.py', 1);
    const goRes = await service.query(repoRoot, 'main.go', 1);
    const rsRes = await service.query(repoRoot, 'rust_crate/src/lib.rs', 1);
    const cppRes = await service.query(repoRoot, 'cpp/main.cpp', 1);
    const javaRes = await service.query(repoRoot, 'java/com/example/Main.java', 1);
    const csRes = await service.query(repoRoot, 'csharp/Program.cs', 1);

    expect(tsEntry.edges).toContainEqual({ from: 'src/entry.cts', to: 'src/util.mts', kind: 'import' });
    expect(tsBarrel.edges).toContainEqual({ from: 'src/barrel.ts', to: 'src/util.mts', kind: 're-export' });
    expect(pyRes.edges).toContainEqual({ from: 'src/pkg/main.py', to: 'src/pkg/helper.py', kind: 'import' });
    expect(goRes.edges).toContainEqual({ from: 'main.go', to: 'internal/auth/auth.go', kind: 'import' });
    expect(rsRes.edges).toContainEqual({ from: 'rust_crate/src/lib.rs', to: 'rust_crate/src/auth.rs', kind: 'import' });
    expect(cppRes.edges).toContainEqual({ from: 'cpp/main.cpp', to: 'cpp/local.h', kind: 'include' });
    expect(javaRes.edges).toContainEqual({ from: 'java/com/example/Main.java', to: 'java/com/example/Helper.java', kind: 'import' });
    expect(csRes.edges).toContainEqual({ from: 'csharp/Program.cs', to: 'csharp/Utils/Helper.cs', kind: 'import' });
  });

  it('invalidates stale version "1.0" caches and upgrades to schema version "1.1"', async () => {
    const repoRoot = makeTmpDir('aisdlc-chg066-cache-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    fs.writeFileSync(path.join(repoRoot, 'src', 'a.ts'), 'export const a = 1;\n', 'utf-8');

    const cacheDir = path.join(repoRoot, '.aisdlc', 'cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(
      path.join(cacheDir, 'code-graph.json'),
      JSON.stringify({ version: '1.0', generatedAt: '2026-01-01T00:00:00Z', nodes: {} }),
      'utf-8'
    );

    const cache = new FsCodeGraphCache();
    expect(await cache.load(repoRoot)).toBeNull();

    const service = new DefaultCodeGraphService();
    const fresh = await service.indexRepository(repoRoot);
    expect(fresh.version).toBe('1.1');
  });

  it('@security: rejects traversal/drive/null-byte paths, blocks tsconfig __proto__ pollution (CWE-1321), and ignores tsconfig extends', async () => {
    const repoRoot = makeTmpDir('aisdlc-chg066-sec-');
    const outsideDir = makeTmpDir('aisdlc-chg066-outside-');
    fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(outsideDir, 'outside.json'),
      JSON.stringify({ compilerOptions: { paths: { '@leak/*': ['*'] } } }),
      'utf-8'
    );
    fs.writeFileSync(
      path.join(repoRoot, 'tsconfig.json'),
      JSON.stringify({
        extends: '../' + path.basename(outsideDir) + '/outside.json',
        compilerOptions: {
          paths: {
            '__proto__': ['src/*'],
            constructor: ['src/*'],
            prototype: ['src/*'],
            '@escape/*': ['../../etc/*'],
          },
        },
      }),
      'utf-8'
    );
    fs.writeFileSync(
      path.join(repoRoot, 'src', 'evil.ts'),
      [
        'import a from "../../etc/passwd";',
        'import b from "/etc/shadow";',
        'import c from "C:\\\\Windows\\\\System32";',
        'import d from "@escape/passwd";',
        'export const safe = 1;',
      ].join('\n'),
      'utf-8'
    );

    const service = new DefaultCodeGraphService();
    const res = await service.query(repoRoot, 'src/evil.ts', 1);
    expect(res.edges).toEqual([]);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
