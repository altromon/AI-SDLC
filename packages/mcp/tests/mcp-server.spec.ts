// Architecture Verification: CMP-MCP-SERVER
/**
 * @aisdlc/mcp Integration and Unit Tests
 * Cites: FR-028-NATIVE-MCP-SERVER-001
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createMcpServer } from '../src/server.js';

function resourceText(result: unknown): string {
  return String((result as { contents: Array<{ text?: unknown }> }).contents[0]?.text ?? '');
}

function toolText(result: unknown): string {
  return (result as { content: Array<{ text: string }> }).content[0].text;
}

describe('AI-SDLC Model Context Protocol (MCP) Server Suite', () => {
  let client: Client;
  let server: ReturnType<typeof createMcpServer>;

  beforeAll(async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    server = createMcpServer({ rootDir: process.cwd(), enableAuditLog: false });
    await server.connect(serverTransport);

    client = new Client({ name: 'test-mcp-client', version: '1.0.0' }, { capabilities: {} });
    await client.connect(clientTransport);
  });

  afterAll(async () => {
    await client.close();
    await server.close();
  });

  describe('Discovery: Tools & Resources Registration', () => {
    it('should register all expected tools including summary commands (new, verify, report)', async () => {
      const response = await client.listTools();
      const toolNames = response.tools.map((t) => t.name);

      // Summary commands requested by user
      expect(toolNames).toContain('new');
      expect(toolNames).toContain('verify');
      expect(toolNames).toContain('report');

      // SDD and Quality tools
      expect(toolNames).toContain('sdd_change_new');
      expect(toolNames).toContain('sdd_check_fix');
      expect(toolNames).toContain('sdd_deposit');
      expect(toolNames).toContain('sdd_integrate');
      expect(toolNames).toContain('get_active_handoff');
      expect(toolNames).toContain('verify_quality');
      expect(toolNames).toContain('verify_schemas');
      expect(toolNames).toContain('verify_security');
      expect(toolNames).toContain('verify_traceability');
      expect(toolNames).toContain('verify_governance');
      expect(toolNames).toContain('verify_testing');
      expect(toolNames).toContain('verify_licenses');
      expect(toolNames).toContain('verify_duplicates');
      expect(toolNames).toContain('report_dashboard');
      expect(toolNames).toContain('report_quality');
      expect(toolNames).toContain('kpi_pr');
      expect(toolNames).toContain('kpi_release');
      expect(toolNames).toContain('git_detect_author');
      expect(toolNames).toContain('verify_friction');
      expect(toolNames).toContain('verify_pdac');
      expect(toolNames).toContain('verify_privacy');
      expect(toolNames).toContain('verify_architecture');
      expect(toolNames).toContain('verify_test_quality');
      expect(toolNames).toContain('inspect_element');

      expect(response.tools.length).toBeGreaterThanOrEqual(22);
    });

    it('should register all canonical read-only context resources', async () => {
      const response = await client.listResources();
      const uris = response.resources.map((r) => r.uri);

      expect(uris).toContain('aisdlc://policies/quality');
      expect(uris).toContain('aisdlc://policies/licenses');
      expect(uris).toContain('aisdlc://policies/privacy');
      expect(uris).toContain('aisdlc://changes/active');
      expect(uris).toContain('aisdlc://changes/completed');
      expect(uris).toContain('aisdlc://status/summary');
    });
  });

  describe('Resources Execution', () => {
    it('should read quality-policy.yaml via aisdlc://policies/quality', async () => {
      const result = await client.readResource({ uri: 'aisdlc://policies/quality' });
      expect(result.contents.length).toBe(1);
      expect(resourceText(result)).toContain('cyclomatic_complexity');
    });

    it('should read license-policy.yaml via aisdlc://policies/licenses', async () => {
      const result = await client.readResource({ uri: 'aisdlc://policies/licenses' });
      expect(result.contents.length).toBe(1);
      expect(resourceText(result)).toContain('permissive_free');
    });

    it('should list active SDD changes via aisdlc://changes/active', async () => {
      const result = await client.readResource({ uri: 'aisdlc://changes/active' });
      expect(result.contents.length).toBe(1);
      const parsed = JSON.parse(resourceText(result));
      expect(Array.isArray(parsed)).toBe(true);
    });

    it('should list completed SDD changes via aisdlc://changes/completed', async () => {
      const result = await client.readResource({ uri: 'aisdlc://changes/completed' });
      expect(result.contents.length).toBe(1);
      const parsed = JSON.parse(resourceText(result));
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed).toContain('chg-028-native-mcp-server');
    });

    it('should read summary status via aisdlc://status/summary', async () => {
      const result = await client.readResource({ uri: 'aisdlc://status/summary' });
      expect(result.contents.length).toBe(1);
      const summary = JSON.parse(resourceText(result));
      expect(summary.qualityPolicyExists).toBe(true);
      expect(summary.licensePolicyExists).toBe(true);
    });
  });

  describe('Summary Tools Execution', () => {
    it('should execute summary tool "new" in dry-run mode', async () => {
      const result = await client.callTool({
        name: 'new',
        arguments: { targetDir: 'scratch/test-mcp-new', dryRun: true, ci: 'github' },
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.success).toBe(true);
      expect(content.ciProvider).toBe('github');
      expect(content.directoriesCreated).toContain('templates/ci');
    });

    it('should execute summary tool "verify" returning consolidated gates (default full profile)', async () => {
      const result = await client.callTool({
        name: 'verify',
        arguments: { requireCoverageReport: false },
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      if (!content.success) {
        console.error('FAILED GATES IN MCP VERIFY:', JSON.stringify(content.gates.filter((g: any) => !g.success), null, 2));
      }
      expect(content.success).toBe(true);
      expect(content.profile).toBe('full');
      expect(content.totalGates).toBe(14);
      expect(content.passedGates).toBe(14);
      expect(content.failedGates).toBe(0);
    });

    it('should execute summary tool "verify" with profile "lite" evaluating only essential gates', async () => {
      const result = await client.callTool({
        name: 'verify',
        arguments: { profile: 'lite', requireCoverageReport: false },
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.success).toBe(true);
      expect(content.profile).toBe('lite');
      expect(content.totalGates).toBe(3);
      expect(content.passedGates).toBe(3);
      expect(content.failedGates).toBe(0);
      const gateNames = content.gates.map((g: any) => g.name);
      expect(gateNames).toEqual(['quality', 'licenses', 'security']);
    });

    it('should execute summary tool "report" generating dashboard and quality report metadata', async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-mcp-report-'));
      fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'src', 'sample.ts'), 'export function sample() { return 1; }\n', 'utf-8');
      try {
        const result = await client.callTool({
          name: 'report',
          arguments: { root: tmpDir },
        });

        expect(result.isError).toBeFalsy();
        const content = JSON.parse(toolText(result));
        expect(content.success).toBe(true);
        expect(content.dashboard.outputPath).toContain('dashboard.html');
        expect(content.qualityReport.totalFunctions).toBeGreaterThan(0);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      }
    });
  });

  describe('Granular SDD and Quality Tools Execution', () => {
    it('should execute "get_active_handoff" for chg-028-native-mcp-server', async () => {
      const result = await client.callTool({
        name: 'get_active_handoff',
        arguments: { change: 'chg-028-native-mcp-server' },
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.success).toBe(true);
      expect(content.changeId).toBe('chg-028-native-mcp-server');
      expect(content.files['handoff.yaml']).toBeDefined();
      expect(content.files['proposal.md']).toBeDefined();
      expect(content.files['tasks.md']).toBeDefined();
    });

    it('should execute "verify_quality" and evaluate maintainability and cyclomatic complexity', async () => {
      const result = await client.callTool({
        name: 'verify_quality',
        arguments: { requireCoverageReport: false },
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.success).toBe(true);
      expect(content.passCount).toBeGreaterThan(0);
      expect(content.totalFunctions).toBeGreaterThan(0);
    });

    it('should execute "git_detect_author" detecting agent author identity', async () => {
      const result = await client.callTool({
        name: 'git_detect_author',
        arguments: {},
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.authorType).toBeDefined();
      expect(content.model).toBeDefined();
    });

    it('should execute "verify_friction" and audit anti-bypass rules', async () => {
      const result = await client.callTool({
        name: 'verify_friction',
        arguments: {
          diffFiles: ['src/index.ts'],
        },
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.success).toBe(true);
      expect(content.profile).toBeDefined();
      expect(content.violations).toBeDefined();
    });

    it('should execute "verify_pdac" and verify product graph integrity', async () => {
      const result = await client.callTool({
        name: 'verify_pdac',
        arguments: {},
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.success).toBe(true);
      expect(content.totalNodes).toBeGreaterThan(0);
      expect(content.drifts).toHaveLength(0);
    });

    it('should execute "inspect_element" and return technical summary with graph relations', async () => {
      const result = await client.callTool({
        name: 'inspect_element',
        arguments: {
          query: 'CMP-CORE',
        },
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.found).toBe(true);
      expect(content.id).toBe('CMP-CORE');
      expect(content.relatedItems.length).toBeGreaterThan(0);
      expect(content.markdown).toContain('CMP-CORE');
    });

    it('should execute "kpi_release" and aggregate release metrics', async () => {
      const result = await client.callTool({
        name: 'kpi_release',
        arguments: {
          release: 'HEAD',
          base: 'HEAD',
        },
      });

      expect(result.isError).toBeFalsy();
      const content = JSON.parse(toolText(result));
      expect(content.releaseBranch).toBe('HEAD');
      expect(content.totalCommits).toBeDefined();
      expect(content.authorStats).toBeDefined();
    });

    it('should sanitize sensitive patterns via DLP filter in get_active_handoff (#74)', async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-mcp-dlp-'));
      try {
        const changeDir = path.join(tmpDir, 'specs', 'changes', 'active', 'chg-dlp-test');
        fs.mkdirSync(changeDir, { recursive: true });
        const fakeGhp = ['ghp_', '1234567890abcdefghijklmnopqrstuvwxyzABCD'].join('');
        fs.writeFileSync(
          path.join(changeDir, 'proposal.md'),
          `Contact: secret.owner@corporate.io and token ${fakeGhp}`
        );

        const result = await client.callTool({
          name: 'get_active_handoff',
          arguments: { change: 'chg-dlp-test', root: tmpDir },
        });

        expect(result.isError).toBeFalsy();
        const rawText = toolText(result);
        expect(rawText).toContain('[REDACTED:EMAIL]');
        expect(rawText).toContain('[REDACTED:API_TOKEN]');
        expect(rawText).not.toContain('secret.owner@corporate.io');
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      }
    });
  });
});
