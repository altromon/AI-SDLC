// Cites: FR-028-NATIVE-MCP-SERVER-001, FR-047-MCP-SERVER-HARDENING-DLP-001
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMcpServer } from '../src/server.js';

describe('MCP Tools Composite Branch Paths (Happy / Sad / Boundary / Malformed)', () => {
  let tmpDir: string;
  let client: Client;
  let server: ReturnType<typeof createMcpServer>;

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-mcp-br-'));
    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'src', 'index.ts'), 'export const x = 1;\n', 'utf-8');

    server = createMcpServer({ rootDir: tmpDir });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);

    client = new Client({ name: 'test-client', version: '1.0.0' }, { capabilities: {} });
    await client.connect(clientTransport);
  });

  afterEach(async () => {
    await client.close();
    await server.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch {
      // Ignore transient Windows EPERM lock during temp dir cleanup
    }
  });

  it('exercises path traversal confinement, doctor, and git_detect_author', async () => {
    // Path traversal blocked
    const travRes = await client.callTool({ name: 'verify_quality', arguments: { root: '../../outside' } });
    expect(travRes.isError).toBe(true);

    // doctor (offline for deterministic local execution)
    const docRes = await client.callTool({ name: 'doctor', arguments: { root: tmpDir, offline: true } });
    expect(docRes.isError).toBeFalsy();

    // git_detect_author
    const authRes = await client.callTool({ name: 'git_detect_author', arguments: {} });
    expect(authRes.isError).toBeFalsy();
  });

  it('exercises SDD lifecycle tools (sdd_change_new, get_active_handoff, sdd_deposit, sdd_check_fix, sdd_integrate)', async () => {
    const newChg = await client.callTool({
      name: 'sdd_change_new',
      arguments: { root: tmpDir, name: 'Add MCP branch test', profile: 'minor' },
    });
    expect(newChg.isError).toBeFalsy();
    const newChgContent = newChg.content as Array<{ text: string }>;
    const newChgData = JSON.parse(newChgContent[0].text);
    expect(newChgData.changeId).toBeTruthy();

    const handoffRes = await client.callTool({
      name: 'get_active_handoff',
      arguments: { root: tmpDir, change: newChgData.changeId },
    });
    expect(handoffRes.isError).toBeFalsy();

    const missingHandoff = await client.callTool({
      name: 'get_active_handoff',
      arguments: { root: tmpDir, change: 'chg-nonexistent-999' },
    });
    expect(missingHandoff.isError).toBe(true);

    const depRes = await client.callTool({
      name: 'sdd_deposit',
      arguments: { root: tmpDir, change: newChgData.changeId, framework: 'openspec', requirements: ['FR-1'] },
    });
    expect(depRes.isError).toBeFalsy();

    // Ensure scaffolded product & SDD consumer docs conform to PDaC v0.3
    const prodDir = path.join(tmpDir, 'specs', 'product');
    fs.writeFileSync(path.join(prodDir, 'act-001.md'), '---\nid: ACT-001\ntype: actor\ntitle: User\nstatus: draft\nactor-kind: human\n---\n## Role\nUser\n\n## Responsibilities\n- Use system\n', 'utf-8');
    fs.writeFileSync(path.join(prodDir, 'uc-001.md'), '---\nid: UC-001\ntype: use-case\ntitle: Branch Test\nstatus: draft\nprimary-actor: ACT-001\n---\n## Summary\nSummary\n\n## Main Flow\n1. Step\n', 'utf-8');
    const frFiles = fs.existsSync(prodDir) ? fs.readdirSync(prodDir).filter((f) => f.toUpperCase().startsWith('FR-')) : [];
    const { contentDigestBytes } = await import('@aisdlc/core');
    const frDigests = new Map<string, string>();
    for (const f of frFiles) {
      const frId = f.replace(/\.md$/, '').toUpperCase();
      const raw = fs.readFileSync(path.join(prodDir, f), 'utf-8');
      const gherkinMatch = raw.match(/```gherkin[\s\S]*?```/);
      const gherkinBlock = gherkinMatch ? `\n\n${gherkinMatch[0]}\n` : '';
      const updated = `---\nid: ${frId}\ntype: functional-requirement\ntitle: "${frId}"\nstatus: draft\nderived-from: [UC-001]\nverification:\n  - scenario-ref: SB-001\n---\n## Requirement\nThe system MUST support ${frId}.\n\n## Rationale\nRequired for MCP branch test.${gherkinBlock}`;
      fs.writeFileSync(path.join(prodDir, f), updated, 'utf-8');
      frDigests.set(frId, contentDigestBytes(Buffer.from(updated.replace(/\r\n/g, '\n'), 'utf-8')));
      fs.writeFileSync(path.join(prodDir, 'sb-001.md'), `---\nid: SB-001\ntype: structured-behaviour\ntitle: Nominal\nstatus: draft\nillustrates: [UC-001]\ngiven:\n  - active state\nwhen: action runs\nthen:\n  - succeeds\n---\n## Intent\n[COVERS: NOMINAL]\n\n## Boundaries\nNominal.\n`, 'utf-8');
    }

    const chgDir = path.join(tmpDir, 'specs', 'changes', 'active', newChgData.changeId);
    const patchScope = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) { patchScope(full); continue; }
        if (!entry.name.endsWith('.md')) continue;
        let raw = fs.readFileSync(full, 'utf-8');
        for (const [frId, digest] of frDigests) {
          if (raw.includes(frId)) {
            raw = raw.replace(new RegExp(`(id:\\s*${frId}\\s*\\r?\\n\\s*digest:\\s*)(?:sha256:)?[0-9a-f]+`, 'g'), `$1${digest}`);
          }
        }
        if (raw.startsWith('---') && !raw.includes('pdac-scope:')) {
          const scopeBlock = raw.includes('citations:')
            ? 'pdac-scope: cited\n'
            : 'pdac-scope: none\npdac-scope-reason: "Synthetic MCP branch test"\n';
          raw = raw.replace(/^---\r?\n/, `---\n${scopeBlock}`);
        }
        fs.writeFileSync(full, raw, 'utf-8');
      }
    };
    patchScope(chgDir);

    const fixRes = await client.callTool({ name: 'sdd_check_fix', arguments: { root: tmpDir } });
    // Scaffolded change generates .feature files without step defs -> gherkinInSync: false, pdacInSync: true
    expect(fixRes.isError).toBe(true);
    const fixContent = fixRes.content as Array<{ text: string }>;
    const fixData = JSON.parse(fixContent[0].text);
    expect(fixData.success).toBe(false);
    expect(fixData.gherkinInSync).toBe(false);
    expect(fixData.pdacInSync).toBe(true);
    expect(fixData.extractedFeaturesCount).toBe(2);
    expect(typeof fixData.syncedDigestsCount).toBe('number');

    const intRes = await client.callTool({
      name: 'sdd_integrate',
      arguments: { root: tmpDir, change: newChgData.changeId },
    });
    // Pending tasks -> fails with structured non-success payload
    expect(intRes.isError).toBe(true);
    const intData = JSON.parse((intRes.content as Array<{ text: string }>)[0].text);
    expect(intData.success).toBe(false);
    expect(intData.changeId).toBe(newChgData.changeId);
    expect(intData.pendingTasks.length).toBeGreaterThan(0);
  });

  it('exercises reporting, KPI, migrate, and inspect_element tools', async () => {
    // report_quality & report_dashboard
    const rqRes = await client.callTool({ name: 'report_quality', arguments: { root: tmpDir } });
    expect(rqRes.isError).toBeFalsy();

    const rdRes = await client.callTool({ name: 'report_dashboard', arguments: { root: tmpDir } });
    expect(rdRes.isError).toBeFalsy();

    // kpi_pr & kpi_release on non-git tmpDir (sad path)
    const kpiPrRes = await client.callTool({ name: 'kpi_pr', arguments: { root: tmpDir } });
    expect(kpiPrRes.isError).toBeFalsy();
    const kpiPrData = JSON.parse((kpiPrRes.content as Array<{ text: string }>)[0].text);
    expect(kpiPrData.baseRef).toBe('main');
    expect(kpiPrData.headRef).toBe('HEAD');
    expect(kpiPrData.totalCommits).toBe(0);
    expect(kpiPrData.commitRecords).toEqual([]);

    const kpiRelRes = await client.callTool({
      name: 'kpi_release',
      arguments: { root: tmpDir, release: 'release/v1.0.0' },
    });
    expect(kpiRelRes.isError).toBeFalsy();
    const kpiRelData = JSON.parse((kpiRelRes.content as Array<{ text: string }>)[0].text);
    expect(kpiRelData.releaseBranch).toBe('release/v1.0.0');
    expect(kpiRelData.totalCommits).toBe(0);
    expect(kpiRelData.authorStats).toEqual([]);

    // migrate dryRun
    const migRes = await client.callTool({ name: 'migrate', arguments: { root: tmpDir, dryRun: true } });
    expect(migRes.isError).toBeFalsy();
    const migData = JSON.parse((migRes.content as Array<{ text: string }>)[0].text);
    expect(migData.success).toBe(true);
    expect(migData.exitCode).toBe(0);
    expect(migData.summary).toEqual({ upToDate: 0, cleanUpdated: 0, overridesPreserved: 0, conflicts: 0 });

    // inspect_element missing
    const inspMiss = await client.callTool({ name: 'inspect_element', arguments: { root: tmpDir, query: 'NOPE-999' } });
    expect(inspMiss.isError).toBe(true);
  }, 20000);
});
