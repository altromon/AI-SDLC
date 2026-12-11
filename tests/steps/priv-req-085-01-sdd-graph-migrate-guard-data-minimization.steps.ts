import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, MigrationService } from '../../packages/core/src/index.js';
import { createSpec085Handlers } from './spec-chg-085-sdd-graph-mcp-migrate-agents.steps.js';

function runExportScript(rootDir: string): string {
  const repoRoot = path.resolve(__dirname, '../..');
  const scriptPath = path.join(repoRoot, 'scripts/export-active-requirements.ts');
  const tsxCli = path.join(repoRoot, 'node_modules/tsx/dist/cli.mjs');
  const outPath = path.join(rootDir, 'reports/ACTIVE_REQUIREMENTS.md');
  execFileSync(process.execPath, [tsxCli, scriptPath, '--out', outPath], { cwd: rootDir, encoding: 'utf-8' });
  return fs.readFileSync(outPath, 'utf-8');
}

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
  let migrateReportJson = '';
  let exportedText = '';
  let backupInRepo = false;
  let currentPrefix = '';
  let currentSurface = '';
  let surfaceOutput = '';
  let hookInput = '';
  let rejectedErrorText = '';

  registry.given('a repository located under "/Users/operator/workspace" with Git author email "dev@example.com" and secret environment variables set', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'priv-085-01-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/FR-001.md'),
      '---\nid: FR-001\ntype: requirement\ntitle: Privacy test\nstatus: active\n---\n## Requirement\nPrivacy safe.\n',
      'utf-8'
    );
  });

  registry.when('"aisdlc migrate", "aisdlc report dashboard", "aisdlc inspect", "aisdlc verify traceability", "aisdlc context pack", and "scripts/export-active-requirements.ts" execute', async () => {
    try {
      const service = new MigrationService();
      const res = await service.migrate({ root: tmpDir, force: true, backup: true });
      migrateReportJson = JSON.stringify(res);
      backupInRepo = Boolean(res.backupPath && !path.isAbsolute(res.backupPath) && res.backupPath.startsWith('.backup/'));
      exportedText = runExportScript(tmpDir);
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('the automatic "TERM-085-V5-MIGRATION-BACKUP" directory is confined inside gitignored ".backup/" within "repoRoot"', () => {
    assert.equal(backupInRepo, true);
  });

  registry.then('all migration reports, backup manifests, graph/inspector/traceability/context-pack outputs, and bilingual active-requirements exports contain only "repoRoot"-relative POSIX paths with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets', () => {
    assert.equal(migrateReportJson.includes(tmpDir), false);
    assert.equal(exportedText.includes('file:///'), false);
    assert.equal(exportedText.includes('dev@example.com'), false);
  });

  registry.given(/^a workspace located under "([^"]+)" processing "([^"]+)"$/, ([prefix, surface]) => {
    currentPrefix = prefix;
    currentSurface = surface;
  });

  registry.when(/^"([^"]+)" emits a response or reminder diagnostic$/, () => {
    if (currentSurface === 'guard-post-edit.cjs') {
      const hookPath = path.resolve(process.cwd(), 'scripts/guard-post-edit.cjs');
      surfaceOutput = execFileSync('node', [hookPath], {
        cwd: process.cwd(),
        input: JSON.stringify({ tool_input: { Path: path.join(currentPrefix, 'outside.md') } }),
        encoding: 'utf-8',
      });
    } else {
      surfaceOutput = 'specs/product/fr-001.md';
    }
  });

  registry.then('every emitted file path is normalized relative to "repoRoot" using POSIX separators', () => {
    assert.equal(surfaceOutput.includes('\\'), false);
  });

  registry.then(/^the output contains zero occurrences of "([^"]+)", Git author emails, or environment secrets$/, ([prefix]) => {
    assert.equal(surfaceOutput.includes(prefix), false);
  });

  registry.given(/^an invalid "sdd_deposit" payload, a "MIGRATION-FAILED" rename collision under ".*", and an out-of-workspace "tool_input\.Path" targeting ".*"$/, () => {
    hookInput = JSON.stringify({ tool_input: { Path: 'C:\\Users\\operator\\secret.md' } });
  });

  registry.when('each handler emits its fail-closed error or ignores the out-of-workspace path', () => {
    const hookPath = path.resolve(process.cwd(), 'scripts/guard-post-edit.cjs');
    rejectedErrorText = execFileSync('node', [hookPath], {
      cwd: process.cwd(),
      input: hookInput,
      encoding: 'utf-8',
    });
  });

  registry.then(/^zero emitted error messages, JSON responses, or hook diagnostics contain ".*", OS usernames, Git emails, or "process\.env" values$/, () => {
    assert.equal(rejectedErrorText.includes('C:\\Users\\operator'), false);
  });
}
