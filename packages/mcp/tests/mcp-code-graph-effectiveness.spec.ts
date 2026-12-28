/**
 * RED Phase Unit & Integration Suite for CHG-097 MCP Code Graph Effectiveness (@aisdlc/mcp)
 * Cites: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001, SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS,
 *        SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS
 * Tag: @CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS @automated
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import { afterEach, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ListRootsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { createMcpServer, parseSafeFileRootUri, queryMcpClientRoot } from '../src/server.js';
import { isDirectCliExecution, parseMcpCliArgs } from '../src/cli.js';
import {
  assertWithinRoot,
  canonicalizeViaNearestAncestor,
  checkAllowedRoots,
  isPathEscaping,
  resolveEffectiveTargetRoot,
  resolveRoot,
} from '../src/tools/security.js';

function toolText(result: unknown): string {
  return (result as { content: Array<{ text: string }> }).content[0].text;
}

describe('CHG-097: MCP Code Graph Effectiveness & Root Confinement (@aisdlc/mcp)', () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(prefix: string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    tmpDirs.push(dir);
    return dir;
  }

  function writeRel(root: string, relPath: string, content: string): void {
    const full = path.join(root, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  }

  async function withMcpClient<T>(
    options: {
      rootDir?: string;
      allowExternalRoots?: boolean;
      allowedRoots?: string[];
      clientRoots?: Array<{ uri: string; name?: string }>;
    },
    fn: (client: Client) => Promise<T>
  ): Promise<T> {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer({
      rootDir: options.rootDir,
      allowExternalRoots: options.allowExternalRoots,
      allowedRoots: options.allowedRoots,
      enableAuditLog: false,
    });
    await server.connect(serverTransport);

    const hasRootsCap = options.clientRoots !== undefined;
    const client = new Client(
      { name: 'test-mcp-097-client', version: '1.0.0' },
      { capabilities: hasRootsCap ? { roots: {} } : {} }
    );
    if (options.clientRoots !== undefined) {
      const rootsList = options.clientRoots;
      client.setRequestHandler(ListRootsRequestSchema, async () => ({ roots: rootsList }));
    }
    await client.connect(clientTransport);
    try {
      return await fn(client);
    } finally {
      await client.close();
      await server.close();
    }
  }

  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  describe('#289 (MCP): query_code_graph default compact: true & direction: "both", plus explicit overrides', () => {
    it('defaults to compact: true and direction: "both", and supports explicit compact: false and direction: "in" | "out"', async () => {
      const repoRoot = makeTmpDir('aisdlc-mcp-097-289-');
      writeRel(
        repoRoot,
        'src/caller.ts',
        [
          "import { centerApi } from './center.js';",
          'function privateCaller() { return 0; }',
          'export function invokeCenter() { return centerApi() + privateCaller(); }',
        ].join('\n')
      );
      writeRel(
        repoRoot,
        'src/center.ts',
        [
          "import { leafApi } from './leaf.js';",
          'function privateCenter() { return 1; }',
          'export function centerApi() { return leafApi() + privateCenter(); }',
        ].join('\n')
      );
      writeRel(
        repoRoot,
        'src/leaf.ts',
        [
          'function privateLeaf() { return 2; }',
          'export function leafApi() { return privateLeaf(); }',
        ].join('\n')
      );

      await withMcpClient({ rootDir: repoRoot }, async (client) => {
        // Default: compact: true, direction: 'both'
        const defaultRes = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'src/center.ts', depth: 1 },
        });
        expect(defaultRes.isError).toBe(false);
        const defaultPayload = JSON.parse(toolText(defaultRes)) as {
          nodes: Array<Record<string, unknown>>;
        };
        const defaultPaths = defaultPayload.nodes.map((n) => n.path);
        expect(defaultPaths).toEqual(
          expect.arrayContaining(['src/center.ts', 'src/caller.ts', 'src/leaf.ts'])
        );

        const centerNode = defaultPayload.nodes.find((n) => n.path === 'src/center.ts')!;
        const leafNode = defaultPayload.nodes.find((n) => n.path === 'src/leaf.ts')!;
        expect(centerNode.sha256).toBeTypeOf('string');
        expect(leafNode.sha256).toBeUndefined();
        expect(leafNode.mtimeMs).toBeUndefined();
        expect(
          (leafNode.symbols as Array<{ name: string }>).some((s) => s.name === 'privateLeaf')
        ).toBe(false);

        // Explicit compact: false
        const verboseRes = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'src/center.ts', depth: 1, compact: false },
        });
        expect(verboseRes.isError).toBe(false);
        const verbosePayload = JSON.parse(toolText(verboseRes)) as {
          nodes: Array<Record<string, unknown>>;
        };
        const verboseLeaf = verbosePayload.nodes.find((n) => n.path === 'src/leaf.ts')!;
        expect(verboseLeaf.sha256).toBeTypeOf('string');
        expect(verboseLeaf.mtimeMs).toBeTypeOf('number');
        expect(
          (verboseLeaf.symbols as Array<{ name: string }>).some((s) => s.name === 'privateLeaf')
        ).toBe(true);

        // Explicit direction: 'out'
        const outRes = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'src/center.ts', depth: 1, direction: 'out' },
        });
        expect(outRes.isError).toBe(false);
        const outPaths = (JSON.parse(toolText(outRes)) as { nodes: Array<{ path: string }> }).nodes.map(
          (n) => n.path
        );
        expect(outPaths).toContain('src/leaf.ts');
        expect(outPaths).not.toContain('src/caller.ts');

        // Explicit direction: 'in'
        const inRes = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'src/center.ts', depth: 1, direction: 'in' },
        });
        expect(inRes.isError).toBe(false);
        const inPaths = (JSON.parse(toolText(inRes)) as { nodes: Array<{ path: string }> }).nodes.map(
          (n) => n.path
        );
        expect(inPaths).toContain('src/caller.ts');
        expect(inPaths).not.toContain('src/leaf.ts');
      });
    });
  });

  describe('#290 (MCP): Root resolution priority & security confinement (UNC, null byte, symlink)', () => {
    it('resolves effective root in strict priority: params.root > CLI --root > AISDLC_WORKSPACE_ROOT > MCP roots/list > process.cwd()', async () => {
      const paramRoot = makeTmpDir('aisdlc-mcp-097-p-');
      const cliRoot = makeTmpDir('aisdlc-mcp-097-cli-');
      const envRoot = makeTmpDir('aisdlc-mcp-097-env-');
      const clientRoot = makeTmpDir('aisdlc-mcp-097-client-');

      writeRel(paramRoot, 'src/tag.ts', 'export const winnerParam = 1;\n');
      writeRel(cliRoot, 'src/tag.ts', 'export const winnerCli = 2;\n');
      writeRel(envRoot, 'src/tag.ts', 'export const winnerEnv = 3;\n');
      writeRel(clientRoot, 'src/tag.ts', 'export const winnerClient = 4;\n');

      const prevEnv = process.env.AISDLC_WORKSPACE_ROOT;
      try {
        process.env.AISDLC_WORKSPACE_ROOT = envRoot;

        // 1. params.root beats all
        await withMcpClient(
          { rootDir: cliRoot, clientRoots: [{ uri: pathToFileURL(clientRoot).href }] },
          async (client) => {
            const res = await client.callTool({
              name: 'query_code_graph',
              arguments: { target: 'src/tag.ts', depth: 0, root: paramRoot },
            });
            expect(res.isError).toBe(false);
            expect(toolText(res)).toContain('winnerParam');
          }
        );

        // 2. CLI --root (rootDir) beats AISDLC_WORKSPACE_ROOT and MCP roots/list
        await withMcpClient(
          { rootDir: cliRoot, clientRoots: [{ uri: pathToFileURL(clientRoot).href }] },
          async (client) => {
            const res = await client.callTool({
              name: 'query_code_graph',
              arguments: { target: 'src/tag.ts', depth: 0 },
            });
            expect(res.isError).toBe(false);
            expect(toolText(res)).toContain('winnerCli');
          }
        );

        // 3. AISDLC_WORKSPACE_ROOT beats MCP roots/list when rootDir is unset
        await withMcpClient(
          { clientRoots: [{ uri: pathToFileURL(clientRoot).href }] },
          async (client) => {
            const res = await client.callTool({
              name: 'query_code_graph',
              arguments: { target: 'src/tag.ts', depth: 0 },
            });
            expect(res.isError).toBe(false);
            expect(toolText(res)).toContain('winnerEnv');
          }
        );

        // 4. MCP roots/list beats process.cwd() when rootDir and AISDLC_WORKSPACE_ROOT are unset
        delete process.env.AISDLC_WORKSPACE_ROOT;
        await withMcpClient(
          { clientRoots: [{ uri: pathToFileURL(clientRoot).href }] },
          async (client) => {
            const res = await client.callTool({
              name: 'query_code_graph',
              arguments: { target: 'src/tag.ts', depth: 0 },
            });
            expect(res.isError).toBe(false);
            expect(toolText(res)).toContain('winnerClient');
          }
        );
      } finally {
        if (prevEnv === undefined) delete process.env.AISDLC_WORKSPACE_ROOT;
        else process.env.AISDLC_WORKSPACE_ROOT = prevEnv;
      }
    });

    it('ignores UNC / non-localhost file:// URIs from MCP roots/list rather than resolving remote shares', async () => {
      const prevEnv = process.env.AISDLC_WORKSPACE_ROOT;
      delete process.env.AISDLC_WORKSPACE_ROOT;
      try {
        await withMcpClient(
          {
            clientRoots: [
              { uri: 'file://attacker/share/evil-repo' },
              { uri: 'https://attacker.example/repo' },
            ],
          },
          async (client) => {
            const res = await client.callTool({
              name: 'query_code_graph',
              arguments: { target: 'NonExistentUncTarget', depth: 0 },
            });
            expect(res.isError).toBe(true);
            const text = toolText(res);
            expect(text).not.toContain('attacker');
            expect(text).toContain('ERR_TARGET_NOT_FOUND');
          }
        );
      } finally {
        if (prevEnv !== undefined) process.env.AISDLC_WORKSPACE_ROOT = prevEnv;
      }
    });

    it('rejects null bytes in resolveRoot and rejects symlink escapes in assertWithinRoot', () => {
      const workspace = makeTmpDir('aisdlc-mcp-097-sec-ws-');
      const outside = makeTmpDir('aisdlc-mcp-097-sec-out-');
      writeRel(outside, 'secret.txt', 'classified');

      // Null byte & UNC network-share rejection (even when allowedRoots is set)
      expect(() => resolveRoot(`${workspace}\0evil`, workspace)).toThrow(/Security violation/i);
      expect(() => resolveRoot('\\\\attacker\\share\\repo', workspace, { allowedRoots: [workspace] })).toThrow(
        /Security violation/i
      );
      expect(() => resolveRoot('//attacker/share/repo', workspace, { allowedRoots: [workspace] })).toThrow(
        /Security violation/i
      );

      // Symlink escape rejection in assertWithinRoot and checkAllowedRoots
      const linkPath = path.join(workspace, 'escape-link');
      fs.symlinkSync(outside, linkPath, process.platform === 'win32' ? 'junction' : 'dir');
      expect(() => assertWithinRoot('escape-link/secret.txt', workspace, 'path')).toThrow(
        /Security violation/i
      );
      expect(checkAllowedRoots(path.join(linkPath, 'secret.txt'), workspace, [workspace])).toBe(false);
    });

    it('rejects external AISDLC_WORKSPACE_ROOT in resolveEffectiveTargetRoot when allowExternalRoots is false', async () => {
      const workspace = makeTmpDir('aisdlc-mcp-097-env-ws-');
      const outside = makeTmpDir('aisdlc-mcp-097-env-out-');
      const prevEnv = process.env.AISDLC_WORKSPACE_ROOT;
      process.env.AISDLC_WORKSPACE_ROOT = outside;
      try {
        await expect(
          resolveEffectiveTargetRoot(undefined, { allowExternalRoots: false })
        ).rejects.toThrow(/Security violation/i);
        expect(workspace).toBeTruthy();
      } finally {
        if (prevEnv === undefined) delete process.env.AISDLC_WORKSPACE_ROOT;
        else process.env.AISDLC_WORKSPACE_ROOT = prevEnv;
      }
    });

    it('directly exercises parseMcpCliArgs, isDirectCliExecution, queryMcpClientRoot, and resolveEffectiveTargetRoot', async () => {
      expect(parseMcpCliArgs(['node', 'cli.js'])).toEqual({ rootDir: undefined, role: undefined });
      expect(parseMcpCliArgs(['node', 'cli.js', '--root', '/tmp/ws', '--role', 'auditor'])).toEqual({
        rootDir: '/tmp/ws',
        role: 'auditor',
      });
      expect(typeof isDirectCliExecution()).toBe('boolean');

      const server = createMcpServer({ enableAuditLog: false });
      expect(await queryMcpClientRoot(server)).toBeUndefined();

      const fallbackDir = makeTmpDir('aisdlc-mcp-097-eff-');
      const resolved = await resolveEffectiveTargetRoot(undefined, {
        resolveMcpClientRoot: async () => fallbackDir,
      });
      expect(path.resolve(resolved)).toBe(path.resolve(fallbackDir));

      // parseSafeFileRootUri (valid file:// URI, non-file scheme, UNC remote host, malformed URI)
      const validUri = pathToFileURL(fallbackDir).href;
      expect(parseSafeFileRootUri(validUri)).toBe(fallbackDir);
      expect(parseSafeFileRootUri('https://example.com/repo')).toBeUndefined();
      expect(parseSafeFileRootUri('file://attacker/share/repo')).toBeUndefined();
      expect(parseSafeFileRootUri('not-a-valid-uri')).toBeUndefined();

      // canonicalizeViaNearestAncestor & isPathEscaping
      const existingReal = canonicalizeViaNearestAncestor(fallbackDir);
      const nonExistentChild = path.join(fallbackDir, 'future-dir', 'file.ts');
      const canonChild = canonicalizeViaNearestAncestor(nonExistentChild);
      expect(canonChild).toBe(path.join(existingReal, 'future-dir', 'file.ts'));
      expect(isPathEscaping(existingReal, canonChild)).toBe(false);
      expect(isPathEscaping(existingReal, path.dirname(existingReal))).toBe(true);
    });
  });
});
