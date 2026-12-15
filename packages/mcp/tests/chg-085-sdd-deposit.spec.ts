/**
 * RED Integration Tests for TSK-085-01 (CMP-MCP-SERVER):
 * MCP sdd_deposit PDaC v0.3 subgraph arrays, canonical ID validation, and relative POSIX depositedPath
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  extractDepositExtras,
  registerSddDepositTool,
  resolveDepositChangeDirName,
  validateDepositIdArrays,
} from '../src/tools/lifecycle.js';

describe('CHG-085 TSK-085-01: MCP sdd_deposit PDaC v0.3 & Security/Privacy', () => {
  let tmpDir: string;
  let sddDepositHandler: (params: Record<string, unknown>) => Promise<{ content: Array<{ text: string }>; isError?: boolean }>;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-085-mcp-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/changes/active/chg-001'), { recursive: true });

    const server = new McpServer({ name: 'test', version: '1.0.0' });
    const origTool = server.tool.bind(server);
    (server as unknown as { tool: (...args: unknown[]) => unknown }).tool = (...args: unknown[]) => {
      const name = args[0] as string;
      const handler = args[args.length - 1] as typeof sddDepositHandler;
      if (name === 'sdd_deposit') {
        sddDepositHandler = handler;
      }
      return origTool(...(args as Parameters<typeof origTool>));
    };
    registerSddDepositTool(server, { rootDir: tmpDir });
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('accepts domainLifecycles, structuredBehaviours, domainTerms, and constraints and returns repoRoot-relative POSIX depositedPath', async () => {
    const res = await sddDepositHandler({
      changeId: 'CHG-001',
      title: 'PDaC v0.3 deposit',
      requirements: ['FR-001'],
      domainLifecycles: ['LC-001'],
      structuredBehaviours: ['SB-001'],
      domainTerms: ['TERM-001'],
      constraints: ['CON-001'],
    });

    expect(res.isError).not.toBe(true);
    const parsed = JSON.parse(res.content[0].text);
    expect(parsed.depositedPath).toBe('specs/changes/active/chg-001/handoff.yaml');
    expect(parsed.depositedPath).not.toContain(tmpDir);
    expect(parsed.depositedPath).not.toContain('\\');

    const handoffText = fs.readFileSync(path.join(tmpDir, 'specs/changes/active/chg-001/handoff.yaml'), 'utf-8');
    expect(handoffText).toContain('LC-001');
    expect(handoffText).toContain('SB-001');
    expect(handoffText).toContain('TERM-001');
    expect(handoffText).toContain('CON-001');
  });

  it('rejects crafted artifact IDs with traversal or newline YAML injection fail-closed', async () => {
    const res = await sddDepositHandler({
      changeId: 'CHG-001',
      title: 'Malicious deposit',
      requirements: ['../FR-001\nstatus: active'],
    });
    expect(res.isError).toBe(true);
  });

  it('unit tests validateDepositIdArrays, extractDepositExtras, and resolveDepositChangeDirName', () => {
    expect(() => validateDepositIdArrays([['LC-001', 'SB-001']])).not.toThrow();
    expect(() => validateDepositIdArrays([['../BAD']])).toThrow();
    const extras = extractDepositExtras({ domainTerms: ['TERM-001'], constraints: ['CON-001'] });
    expect(extras).toEqual({ domainTerms: ['TERM-001'], constraints: ['CON-001'] });
    expect(resolveDepositChangeDirName(tmpDir, 'CHG-001')).toBe('chg-001');
  });
});
