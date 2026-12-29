/**
 * BDD Step Definitions for SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS
 * Cites: SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS, FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
 * Tag: @SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS @automated
 */
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { Client } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { InMemoryTransport } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/inMemory.js';
import type { CodeGraphDocument } from '../../packages/core/src/code-graph/types.js';
import { DefaultCodeGraphService, resolveStartNodes } from '../../packages/core/src/code-graph/code-graph-service.js';
import { createMcpServer } from '../../packages/mcp/src/server.js';

function toolText(result: unknown): string {
  return (result as { content: Array<{ text: string }> }).content[0].text;
}

export function registerSteps(registry: BddStepRegistry): void {
  let emptyRoot = '';
  let emptyDoc: CodeGraphDocument | null = null;
  let errorPayload = '';
  let matchedStartNodes: string[] = [];

  registry.given(
    'an MCP server whose effective resolved root contains either zero indexed source files (e.g. a cwd mismatch with no .aisdlc directory) or source files that do not match the requested target',
    async () => {
      emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-sb097-fail-'));
      const svc = new DefaultCodeGraphService();
      emptyDoc = await svc.indexRepository(emptyRoot);
      // Remove .aisdlc created by cache save to simulate a cwd mismatch with no .aisdlc
      fs.rmSync(path.join(emptyRoot, '.aisdlc'), { recursive: true, force: true });
    }
  );

  registry.when(
    'query_code_graph is invoked with a target that fails exact path/symbol, exact basename, case-insensitive exact, and bounded case-insensitive substring matching',
    async () => {
      assert.ok(emptyDoc);
      matchedStartNodes = resolveStartNodes(emptyDoc, 'NonExistentTargetSymbol');

      const [ct, st] = InMemoryTransport.createLinkedPair();
      const server = createMcpServer({ rootDir: emptyRoot, enableAuditLog: false });
      await server.connect(st);
      const client = new Client({ name: 'bdd-sb097-fail', version: '1.0.0' }, { capabilities: {} });
      await client.connect(ct);
      try {
        const res = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'NonExistentTargetSymbol', depth: 1 },
        });
        assert.equal(res.isError, true);
        errorPayload = toolText(res);
      } finally {
        await client.close();
        await server.close();
      }
    }
  );

  registry.then('resolveStartNodes returns zero matched start nodes and transitions to CGQ-TARGET-NOT-FOUND', () => {
    assert.deepEqual(matchedStartNodes, []);
  });

  registry.then(
    'the error response emits ERR_TARGET_NOT_FOUND including the effective resolved root path and an actionable diagnostic hint whenever zero source files or no .aisdlc directory are present in that root',
    () => {
      assert.ok(errorPayload.includes('ERR_TARGET_NOT_FOUND'), 'Expected ERR_TARGET_NOT_FOUND');
      const baseSegment = path.basename(emptyRoot);
      assert.ok(errorPayload.includes(baseSegment), 'Expected effective resolved root in error diagnostic');
      assert.ok(
        /AISDLC_WORKSPACE_ROOT|--root|params\.root|roots\/list/i.test(errorPayload),
        'Expected actionable root configuration hint'
      );
      fs.rmSync(emptyRoot, { recursive: true, force: true });
      emptyRoot = '';
    }
  );
}
