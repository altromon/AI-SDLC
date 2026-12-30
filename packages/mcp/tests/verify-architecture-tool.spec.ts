/**
 * RED Phase MCP Gate 15 Tool & Strict Confinement Suite for CHG-098 (@aisdlc/mcp)
 * Cites: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY,
 *        PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION,
 *        ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS,
 *        TSK-098-03
 * Tag: @CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @security @privacy @automated @regression
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../src/server.js';
import * as toolsMod from '../src/tools/index.js';
import { registerVerifyArchitectureTool } from '../src/tools/verification.js';
import {
  resolveTargetRootForTool,
  sanitizeToolCatchError,
  STRICT_CONFINEMENT_REJECTION_MESSAGE,
} from '../src/tools/security.js';

describe('CHG-098: MCP verify_architecture Tool, Strict Confinement & Composite Gate 15', () => {
  let tmpDir: string;
  let extDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-mcp-arch-'));
    extDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-mcp-ext-'));
    delete process.env.AISDLC_MCP_ALLOW_EXTERNAL_ROOTS;
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    fs.rmSync(extDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  it('@nominal registers verify_architecture on MCP server and executes Gate 15 on confined root', async () => {
    const archDir = path.join(tmpDir, 'architecture');
    fs.mkdirSync(archDir, { recursive: true });
    fs.writeFileSync(
      path.join(archDir, '01_intro.md'),
      '---\nid: ARCH-INTRO-MCP\ntype: architecture-introduction\ntitle: MCP Intro\nstatus: approved\nversion: 1.0.0\narc42-section: 1\nnaf-perspective: Enterprise & Capability\ncites-product-actors: [ACT-HUMAN-ENGINEER]\ncites-quality-goals: [QR-001]\ncites-journeys: [JRN-001]\nverification:\n  - id: VER-MCP-1\n    kind: non-executable\n    rule: Narrative\n    rationale: Non-runtime intro\n---\n# Intro\n',
      'utf-8'
    );

    const [ct, st] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer({ rootDir: tmpDir, enableAuditLog: false });
    await server.connect(st);
    const client = new Client({ name: 'test-mcp-arch', version: '1.0.0' }, { capabilities: {} });
    await client.connect(ct);
    try {
      const list = await client.listTools();
      expect(list.tools.some((t) => t.name === 'verify_architecture')).toBe(true);

      const res = await client.callTool({ name: 'verify_architecture', arguments: {} });
      expect(res.isError).toBe(false);
      const text = (res.content as Array<{ text: string }>)[0]?.text ?? '';
      const parsed = JSON.parse(text) as { success: boolean; evaluatedArtifacts: number };
      expect(parsed.success).toBe(true);
      expect(parsed.evaluatedArtifacts).toBe(1);
    } finally {
      await client.close();
      await server.close();
    }
  });

  it('@security @privacy resolveStrictConfinedRoot and verify_architecture reject external/traversal root EVEN when allowExternalRoots is unset, leaking ZERO raw paths in response or audit log', async () => {
    const resolveStrictConfinedRoot = (toolsMod as Record<string, unknown>).resolveStrictConfinedRoot as
      | ((requested: string | undefined, baseRoot: string, allowedRoots?: string[]) => string)
      | undefined;
    expect(
      typeof resolveStrictConfinedRoot,
      'resolveStrictConfinedRoot must be exported from packages/mcp/src/tools/security.ts'
    ).toBe('function');

    // Direct helper check: rejects external root and traversal when allowedRoots is undefined
    expect(() => resolveStrictConfinedRoot!(extDir, tmpDir, undefined)).toThrow();
    expect(() => resolveStrictConfinedRoot!('../../outside-workspace', tmpDir, undefined)).toThrow();

    // End-to-end MCP tool call with audit logging enabled
    const [ct, st] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer({ rootDir: tmpDir, enableAuditLog: true });
    await server.connect(st);
    const client = new Client({ name: 'test-mcp-arch-sec', version: '1.0.0' }, { capabilities: {} });
    await client.connect(ct);
    try {
      const res = await client.callTool({
        name: 'verify_architecture',
        arguments: { root: extDir },
      });
      expect(res.isError).toBe(true);
      const text = (res.content as Array<{ text: string }>)[0]?.text ?? '';
      expect(text).not.toContain(extDir);
      expect(text).not.toContain(extDir.replace(/\\/g, '/'));
      expect(text).not.toContain(tmpDir);
      expect(text).not.toContain('escapes workspace root');

      const auditFile = path.join(tmpDir, 'reports', 'mcp-audit.jsonl');
      if (fs.existsSync(auditFile)) {
        const auditRaw = fs.readFileSync(auditFile, 'utf-8');
        expect(auditRaw).not.toContain(extDir);
        expect(auditRaw).not.toContain(extDir.replace(/\\/g, '/'));
      }
    } finally {
      await client.close();
      await server.close();
    }
  });

  it('@nominal MCP verify({ profile: "full" }) includes Gate 15 (architecture) in runExtendedGates', () => {
    const gates = toolsMod.runExtendedGates(tmpDir);
    expect(gates.map((g) => g.name)).toContain('architecture');
  });

  it('registerVerifyArchitectureTool registers the verify_architecture tool directly on an MCP server', () => {
    const registered: string[] = [];
    const fakeServer = {
      tool: (name: string) => {
        registered.push(name);
      },
    } as unknown as Parameters<typeof registerVerifyArchitectureTool>[0];
    registerVerifyArchitectureTool(fakeServer, { rootDir: tmpDir, enableAuditLog: false });
    expect(registered).toEqual(['verify_architecture']);
  });

  it('@security resolveTargetRootForTool and sanitizeToolCatchError enforce strict confinement and sanitize errors', async () => {
    const confined = await resolveTargetRootForTool(undefined, tmpDir, { rootDir: tmpDir }, true);
    expect(confined).toBe(path.resolve(tmpDir));
    await expect(resolveTargetRootForTool(extDir, tmpDir, { rootDir: tmpDir }, true)).rejects.toThrow(
      STRICT_CONFINEMENT_REJECTION_MESSAGE
    );
    const nonStrict = await resolveTargetRootForTool(extDir, tmpDir, { rootDir: tmpDir, allowExternalRoots: true }, false);
    expect(nonStrict).toBe(path.resolve(extDir));

    const originalErr = new Error(`sensitive path ${extDir}`);
    const sanitized = sanitizeToolCatchError(originalErr, true) as Error;
    expect(sanitized.message).toBe(STRICT_CONFINEMENT_REJECTION_MESSAGE);
    expect(sanitizeToolCatchError(originalErr, false)).toBe(originalErr);
  });
});
