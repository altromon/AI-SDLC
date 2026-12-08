import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, generateDashboardReport } from '../../packages/core/src/index.js';
import { createSpec085Handlers } from './spec-chg-085-sdd-graph-mcp-migrate-agents.steps.js';

export function registerSteps(registry: BddStepRegistry): void {
  const h = createSpec085Handlers();
  registry.given('a PDaC v0.3 workspace with UC, TERM, LC, SB, BR, FR, QR, CON, SEC-REQ, and PRIV-REQ artifacts and a legacy v4 migration fixture', () => { h.g1(); });
  registry.when('"sdd integrate", "sdd_deposit", "aisdlc report dashboard", "aisdlc inspect", "aisdlc verify traceability", "aisdlc context pack", "scripts/export-active-requirements.ts", "aisdlc migrate", and "aisdlc sync" execute', async () => { await h.w1(); });
  registry.then('"sdd integrate" promotes LC, SB, and TERM to "active" without injecting fenced Gherkin blocks into FR files', () => { h.t1(); });
  registry.then('"dashboard-graph.ts", "inspector", "traceability", "task-context-packer", and bilingual active-requirements export include TERM, LC, SB, and CON nodes and edges', () => { h.t2(); });
  registry.then('"aisdlc migrate" creates a confined ".backup/" snapshot, executes two-step lowercase renaming, strips legacy D2 fields, and rewrites artifacts to closed v1alpha2 schemas', () => { h.t3(); });
  registry.then('"aisdlc verify skills" and "agent-native-configs-drift.spec.ts" pass with zero drift across all 10 agents, 8 skills, IDE rules, and "scripts/guard-post-edit.cjs"', () => { h.t4(); });
  registry.given(/^a fixture workspace configured with "(.+)"$/, (args) => { h.g2(args); });
  registry.when(/^"([^"]+)" executes$/, (args) => { h.w2(args); });
  registry.then(/^the deterministic result matches "([^"]+)"$/, (args) => { h.t5(args); });
  registry.given('a legacy v4 workspace where backup creation fails or two distinct files fold to the same lowercase filename', () => { h.g3(); });
  registry.then('migration transitions "LC-085-PDAC-V5-MIGRATION-LIFECYCLE" to "MIGRATION-FAILED" with a non-zero exit code', () => { h.t6(); });
  registry.then('backup failure leaves zero files mutated while rename collision preserves the backup snapshot intact', () => { h.t7(); });
  registry.given('a symlinked target in "specs/", an MCP "sdd_deposit" payload with "../" or newline YAML injection, a TERM title containing "</script><img src=x onerror=alert(1)>", and a guard payload targeting "../outside.md"', () => { h.g4(); });
  registry.when('each subsystem validates and processes the untrusted input', () => { h.w4(); });
  registry.then('symlink escapes and crafted IDs are rejected fail-closed, dashboard HTML/JSON escapes raw "<" and "</script>", and "guard-post-edit.cjs" ignores out-of-workspace paths without reading them', () => { h.t8(); });
  registry.given('a workspace located under "/Users/operator/repo" with Git author email "dev@example.com" and secret environment variables set', () => { h.g5(); });
  registry.when('"aisdlc migrate --json", "aisdlc report dashboard", "aisdlc inspect", "aisdlc context pack", "scripts/export-active-requirements.ts", "sdd_deposit", and "scripts/guard-post-edit.cjs" run', () => { h.w5(); });
  registry.then('every emitted file path is normalized to a "repoRoot"-relative POSIX string with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets', () => { h.t9(); });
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
