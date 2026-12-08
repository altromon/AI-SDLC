import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, generateDashboardReport } from '../../packages/core/src/index.js';
import { registerSteps as registerSpec085 } from './spec-chg-085-sdd-graph-mcp-migrate-agents.steps.js';

export function registerSteps(registry: BddStepRegistry): void {
  registerSpec085(registry);
  let tmpDir = '';
  let rejectedBadId = false;
  let dashboardHtml = '';
  let guardOutsideOut = '';
  let guardSbOut = '';

  let badId = '';
  let outsidePayload = '';
  let sbPayload = '';

  registry.given('an MCP "sdd_deposit" or "sdd integrate" request containing an artifact ID with "../" or newline YAML directives', () => {
    badId = '../FR-001\nevil: true';
  });

  registry.when('the handler validates and processes the request', async () => {
    const core = (await import('../../packages/core/src/index.js')) as Record<string, unknown>;
    const validateFn = core.validateCanonicalArtifactId as ((id: string) => void) | undefined;
    if (typeof validateFn !== 'function') {
      rejectedBadId = false;
      return;
    }
    try {
      validateFn(badId);
      rejectedBadId = false;
    } catch {
      rejectedBadId = true;
    }
  });

  registry.then('the request fails closed with a validation error', () => {
    assert.equal(rejectedBadId, true, 'Expected validateCanonicalArtifactId to exist and reject traversal/newline IDs');
  });

  registry.then('no file outside "specs/" is modified and no forged YAML key or fenced gherkin block is written', () => {
    assert.equal(rejectedBadId, true);
  });

  registry.given('a "TERM-*", "LC-*", "SB-*", or "CON-*" specification whose title contains "</script><img src=x onerror=alert(1)>"', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-085-02-xss-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/term-xss.md'),
      '---\nid: TERM-XSS-01\ntype: domain-term\ntitle: "</script><img src=x onerror=alert(1)>"\nstatus: active\n---\n## Definition\nXSS test\n',
      'utf-8'
    );
  });

  registry.when('"aisdlc report dashboard" builds and serializes the Cytoscape graph', async () => {
    try {
      const outPath = path.join(tmpDir, 'reports/dashboard.html');
      await generateDashboardReport({ rootDir: tmpDir, outputPath: outPath });
      dashboardHtml = fs.readFileSync(outPath, 'utf-8');
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('the serialized HTML/JSON output escapes raw "<" and "</script>" sequences so no executable script tag is emitted', () => {
    assert.equal(dashboardHtml.includes('TERM-XSS-01'), true);
    assert.equal(dashboardHtml.includes('</script><img src=x onerror=alert(1)>'), false);
  });

  registry.given('a post-edit hook payload targeting "../outside.md" and a second payload targeting "specs/product/sb-085-nominal-sdd-graph-migrate-sync.md"', () => {
    outsidePayload = JSON.stringify({ tool_input: { Path: '../outside.md' } });
    sbPayload = JSON.stringify({ tool_input: { Path: 'specs/product/sb-085-nominal-sdd-graph-migrate-sync.md' } });
  });

  registry.when('"scripts/guard-post-edit.cjs" evaluates each payload', () => {
    const hookPath = path.resolve(process.cwd(), 'scripts/guard-post-edit.cjs');
    guardOutsideOut = execFileSync('node', [hookPath], {
      cwd: process.cwd(),
      input: outsidePayload,
      encoding: 'utf-8',
    });
    guardSbOut = execFileSync('node', [hookPath], {
      cwd: process.cwd(),
      input: sbPayload,
      encoding: 'utf-8',
    });
  });

  registry.then('the out-of-workspace path is not read', () => {
    assert.equal(guardOutsideOut.trim(), '');
  });

  registry.then('the "SB-*" edit emits the reminder to run "npx aisdlc gherkin extract", "npx aisdlc pdac recite", and "npx aisdlc check --fix"', () => {
    assert.equal(guardSbOut.includes('npx aisdlc gherkin extract'), true);
    assert.equal(guardSbOut.includes('npx aisdlc pdac recite'), true);
    assert.equal(guardSbOut.includes('npx aisdlc check --fix'), true);
  });
}
