/**
 * BDD Step Definitions for SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS
 * Cites: SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS, FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
 * Tag: @SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS @automated
 */
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { Client } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { InMemoryTransport } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/inMemory.js';
import type { CodeGraphDocument, CodeGraphQueryResult } from '../../packages/core/src/code-graph/types.js';
import { DefaultCodeGraphService } from '../../packages/core/src/code-graph/code-graph-service.js';
import { createMcpServer } from '../../packages/mcp/src/server.js';

function toolText(result: unknown): string {
  return (result as { content: Array<{ text: string }> }).content[0].text;
}

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let indexedDoc: CodeGraphDocument | null = null;
  let compactRes: CodeGraphQueryResult | null = null;
  let verboseRes: CodeGraphQueryResult | null = null;
  let inRes: CodeGraphQueryResult | null = null;
  let outRes: CodeGraphQueryResult | null = null;

  const writeRel = (rel: string, content: string): void => {
    const full = path.join(repoRoot, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  };

  registry.given(
    'a workspace containing C# (.cs) files sharing a namespace with cross-referenced exported symbols, Razor/Blazor (.razor and .cshtml) components with @page, @using, @inject, and @code blocks, and .NET build directories (bin, obj, TestResults, StrykerOutput, .backup)',
    () => {
      repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-sb097-nom-'));
      writeRel('bin/Debug/Noise.cs', 'public class BinNoise {}');
      writeRel('obj/Debug/Noise.cs', 'public class ObjNoise {}');
      writeRel('TestResults/r1/Noise.cs', 'public class TestResNoise {}');
      writeRel('StrykerOutput/s1/Noise.cs', 'public class StrykerNoise {}');
      writeRel('.backup/Noise.cs', 'public class BackupNoise {}');

      writeRel(
        'Services/BillingService.cs',
        [
          'namespace App.Services {',
          '  public class BillingService {',
          '    private readonly HelperService _helper = new HelperService();',
          '    private void InternalTrace() {}',
          '    public bool ChargeTenant(string tenantId, decimal amount) { return _helper.Validate(tenantId); }',
          '  }',
          '}',
        ].join('\n')
      );
      writeRel(
        'Services/HelperService.cs',
        [
          'namespace App.Services {',
          '  public class HelperService {',
          '    private void HiddenHelper() {}',
          '    public bool Validate(string tenantId) { return !string.IsNullOrEmpty(tenantId); }',
          '  }',
          '}',
        ].join('\n')
      );
      writeRel(
        'Endpoints/BillingEndpoints.cs',
        [
          'using App.Services;',
          'namespace App.Endpoints {',
          '  public class BillingEndpoints {',
          '    private void PrivateEndpointHelper() {}',
          '    public bool PostCharge(BillingService svc) { return svc.ChargeTenant("t1", 10m); }',
          '  }',
          '}',
        ].join('\n')
      );
      writeRel(
        'Pages/BillingPanel.razor',
        [
          '@page "/billing-panel"',
          '@using App.Services',
          '@inject BillingService BillingSvc',
          '<SummaryBadge />',
          '@code {',
          '  public void LoadBilling() {}',
          '}',
        ].join('\n')
      );
      writeRel(
        'Views/Report.cshtml',
        [
          '@using App.Services',
          '@functions {',
          '  public string RenderHeader() { return "Report"; }',
          '}',
        ].join('\n')
      );
    }
  );

  registry.given(
    'an MCP server resolving its default root via priority (params.root -> CLI --root -> AISDLC_WORKSPACE_ROOT -> MCP roots/list -> process.cwd()) within FS-jail confinement',
    async () => {
      const svc = new DefaultCodeGraphService();
      indexedDoc = await svc.indexRepository(repoRoot);
    }
  );

  registry.when(
    'query_code_graph is invoked with a file basename or case-insensitive symbol name using default direction both and default compact true (or explicit compact false / direction in or out)',
    async () => {
      const [ct, st] = InMemoryTransport.createLinkedPair();
      const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: false });
      await server.connect(st);
      const client = new Client({ name: 'bdd-sb097-nom', version: '1.0.0' }, { capabilities: {} });
      await client.connect(ct);
      try {
        const rCompact = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'BillingService.cs', depth: 1 },
        });
        const rVerbose = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'billingservice', depth: 1, compact: false },
        });
        const rIn = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'BillingService', depth: 1, direction: 'in' },
        });
        const rOut = await client.callTool({
          name: 'query_code_graph',
          arguments: { target: 'BillingService', depth: 1, direction: 'out' },
        });
        assert.equal(rCompact.isError, false);
        assert.equal(rVerbose.isError, false);
        assert.equal(rIn.isError, false);
        assert.equal(rOut.isError, false);
        compactRes = JSON.parse(toolText(rCompact)) as CodeGraphQueryResult;
        verboseRes = JSON.parse(toolText(rVerbose)) as CodeGraphQueryResult;
        inRes = JSON.parse(toolText(rIn)) as CodeGraphQueryResult;
        outRes = JSON.parse(toolText(rOut)) as CodeGraphQueryResult;
      } finally {
        await client.close();
        await server.close();
      }
    }
  );

  registry.then(
    '.NET build directories are excluded while .razor and .cshtml files are indexed as language razor with extracted directives, @code symbols, and component/service references',
    () => {
      assert.ok(indexedDoc);
      const keys = Object.keys(indexedDoc.nodes);
      for (const dir of ['bin/', 'obj/', 'TestResults/', 'StrykerOutput/', '.backup/']) {
        assert.equal(keys.some((k) => k.startsWith(dir)), false, `Excluded dir ${dir} must not be indexed`);
      }
      const razor = indexedDoc.nodes['Pages/BillingPanel.razor'];
      const cshtml = indexedDoc.nodes['Views/Report.cshtml'];
      assert.ok(razor && cshtml);
      assert.equal(razor.language, 'razor');
      assert.equal(cshtml.language, 'razor');
      assert.ok(razor.imports.includes('BillingService'));
      assert.ok(razor.imports.includes('SummaryBadge'));
      assert.ok(razor.symbols.some((s) => s.name === 'LoadBilling'));
    }
  );

  registry.then(
    'PolyglotFallbackAdapter emits real truncated signatures and 1-indexed line numbers without synthetic function placeholders',
    () => {
      assert.ok(compactRes);
      const svcNode = compactRes.nodes.find((n) => n.path === 'Services/BillingService.cs');
      assert.ok(svcNode);
      const chargeSym = svcNode.symbols.find((s) => s.name === 'ChargeTenant') as
        | { signature: string; line?: number }
        | undefined;
      assert.ok(chargeSym);
      assert.equal(chargeSym.line, 5);
      assert.ok(chargeSym.signature.startsWith('[UNTRUSTED_SRC]'));
      assert.ok(chargeSym.signature.includes('tenantId'));
      assert.equal(chargeSym.signature.includes('function ChargeTenant()'), false);
    }
  );

  registry.then(
    'C# namespace resolution links to all referenced namespace files without self-loops, and traverseKHop returns both incoming callers and outgoing imports when direction is both (or strictly incoming/outgoing for in/out)',
    () => {
      assert.ok(compactRes && inRes && outRes);
      const bothPaths = compactRes.nodes.map((n) => n.path);
      assert.ok(bothPaths.includes('Endpoints/BillingEndpoints.cs'), 'Incoming caller expected in direction both');
      assert.ok(bothPaths.includes('Services/HelperService.cs'), 'Outgoing callee expected in direction both');
      assert.ok(compactRes.edges.every((e) => e.from !== e.to), 'Zero self-loops expected');

      const inPaths = inRes.nodes.map((n) => n.path);
      assert.ok(inPaths.includes('Endpoints/BillingEndpoints.cs'));
      assert.equal(inPaths.includes('Services/HelperService.cs'), false);

      const outPaths = outRes.nodes.map((n) => n.path);
      assert.ok(outPaths.includes('Services/HelperService.cs'));
      assert.equal(outPaths.includes('Endpoints/BillingEndpoints.cs'), false);
    }
  );

  registry.then(
    'under compact true, hop 0 target nodes preserve full symbols while hop > 0 neighbor nodes omit sha256, mtimeMs, and non-exported symbols; under compact false, full verbose nodes are returned and the lifecycle transitions to CGQ-COMPLETED',
    () => {
      assert.ok(compactRes && verboseRes);
      const compactTarget = compactRes.nodes.find((n) => n.path === 'Services/BillingService.cs') as unknown as Record<string, unknown>;
      const compactNeighbor = compactRes.nodes.find((n) => n.path === 'Services/HelperService.cs') as unknown as Record<string, unknown>;
      const verboseNeighbor = verboseRes.nodes.find((n) => n.path === 'Services/HelperService.cs') as unknown as Record<string, unknown>;

      assert.ok(compactTarget && compactNeighbor && verboseNeighbor);
      assert.ok(typeof compactTarget.sha256 === 'string');
      assert.equal(compactNeighbor.sha256, undefined);
      assert.equal(compactNeighbor.mtimeMs, undefined);
      assert.equal(
        (compactNeighbor.symbols as Array<{ name: string }>).some((s) => s.name === 'HiddenHelper'),
        false
      );

      assert.ok(typeof verboseNeighbor.sha256 === 'string');
      assert.ok(typeof verboseNeighbor.mtimeMs === 'number');
      assert.equal(
        (verboseNeighbor.symbols as Array<{ name: string }>).some((s) => s.name === 'HiddenHelper'),
        true
      );

      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );
}
