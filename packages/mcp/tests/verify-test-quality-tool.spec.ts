/**
 * RED Phase MCP Gate 16 Tool & Strict Confinement Suite for CHG-099 (@aisdlc/mcp)
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        TSK-099-02
 * Tag: @CHG-099-AST-ANTI-VACUOUS-TEST-GATE @security @privacy @automated @regression
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../src/server.js';
import * as toolsMod from '../src/tools/index.js';
import * as compositeGates from '../src/tools/composite-gates.js';
import * as verificationTools from '../src/tools/verification.js';

describe('CHG-099: MCP verify_test_quality Tool, Strict Confinement & Composite Gate 16', () => {
  let tmpDir: string;
  let extDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-mcp-tq-'));
    extDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-mcp-tq-ext-'));
    delete process.env.AISDLC_MCP_ALLOW_EXTERNAL_ROOTS;
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    fs.rmSync(extDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  it('@nominal registers verify_test_quality on MCP server and executes Gate 16 on confined root', async () => {
    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'src', 'calc.ts'), 'export const inc = (n: number): number => n + 1;\n', 'utf-8');
    fs.writeFileSync(
      path.join(tmpDir, 'tests', 'calc.spec.ts'),
      "import { expect, it } from 'vitest';\nimport { inc } from '../src/calc.js';\nit('increments', () => { expect(inc(1)).toBe(2); });\n",
      'utf-8'
    );

    const [ct, st] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer({ rootDir: tmpDir, enableAuditLog: false });
    await server.connect(st);
    const client = new Client({ name: 'test-mcp-tq', version: '1.0.0' }, { capabilities: {} });
    await client.connect(ct);
    try {
      const list = await client.listTools();
      expect(list.tools.some((t) => t.name === 'verify_test_quality')).toBe(true);

      const res = await client.callTool({ name: 'verify_test_quality', arguments: {} });
      expect(res.isError).toBe(false);
      const text = (res.content as Array<{ text: string }>)[0]?.text ?? '';
      const parsed = JSON.parse(text) as { success: boolean; filesScanned: number; violationsCount: number };
      expect(parsed.success).toBe(true);
      expect(parsed.filesScanned).toBe(1);
      expect(parsed.violationsCount).toBe(0);
    } finally {
      await client.close();
      await server.close();
    }
  });

  it('@security @privacy verify_test_quality enforces strictConfinement rejecting external/traversal root even when allowExternalRoots is unset, leaking ZERO raw paths in response or mcp-audit.jsonl', async () => {
    const [ct, st] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer({ rootDir: tmpDir, enableAuditLog: true });
    await server.connect(st);
    const client = new Client({ name: 'test-mcp-tq-sec', version: '1.0.0' }, { capabilities: {} });
    await client.connect(ct);
    try {
      const resExt = await client.callTool({
        name: 'verify_test_quality',
        arguments: { root: extDir },
      });
      expect(resExt.isError).toBe(true);
      const textExt = (resExt.content as Array<{ text: string }>)[0]?.text ?? '';
      expect(textExt).not.toContain(extDir);
      expect(textExt).not.toContain(extDir.replace(/\\/g, '/'));
      expect(textExt).not.toContain(tmpDir);
      expect(textExt).not.toContain('escapes workspace root');

      const resTrav = await client.callTool({
        name: 'verify_test_quality',
        arguments: { root: '../../outside-workspace' },
      });
      expect(resTrav.isError).toBe(true);
      const textTrav = (resTrav.content as Array<{ text: string }>)[0]?.text ?? '';
      expect(textTrav).not.toContain('../../outside-workspace');

      const auditFile = path.join(tmpDir, 'reports', 'mcp-audit.jsonl');
      if (fs.existsSync(auditFile)) {
        const auditRaw = fs.readFileSync(auditFile, 'utf-8');
        expect(auditRaw).not.toContain(extDir);
        expect(auditRaw).not.toContain(extDir.replace(/\\/g, '/'));
        expect(auditRaw).not.toContain('../../outside-workspace');
      }
    } finally {
      await client.close();
      await server.close();
    }
  });

  it('@nominal MCP verify({ profile: "full" }) includes Gate 16 (test-quality) in runExtendedGates', () => {
    const govAndArch = compositeGates.runGovernanceAndArchitectureExtendedGates(tmpDir);
    expect(govAndArch.map((g) => g.name)).toContain('test-quality');
    const gates = toolsMod.runExtendedGates(tmpDir);
    expect(gates.map((g) => g.name)).toContain('test-quality');
  });

  it('@nominal registerVerifyTestQualityTool is exported and registers verify_test_quality', () => {
    expect(
      typeof verificationTools.registerVerifyTestQualityTool,
      'registerVerifyTestQualityTool must be exported from packages/mcp/src/tools/verification.ts'
    ).toBe('function');

    const registered: string[] = [];
    const fakeServer = {
      tool: (name: string) => {
        registered.push(name);
      },
    };
    verificationTools.registerVerifyTestQualityTool(fakeServer as never, { rootDir: tmpDir, enableAuditLog: false });
    expect(registered).toEqual(['verify_test_quality']);
  });
});
