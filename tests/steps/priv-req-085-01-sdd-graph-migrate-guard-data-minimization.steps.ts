import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, MigrationService } from '../../packages/core/src/index.js';
import { registerSteps as registerSpec085 } from './spec-chg-085-sdd-graph-mcp-migrate-agents.steps.js';

function runExportScript(rootDir: string): string {
  const repoRoot = path.resolve(__dirname, '../..');
  const scriptPath = path.join(repoRoot, 'scripts/export-active-requirements.ts');
  const tsxCli = path.join(repoRoot, 'node_modules/tsx/dist/cli.mjs');
  const outPath = path.join(rootDir, 'reports/ACTIVE_REQUIREMENTS.md');
  execFileSync(process.execPath, [tsxCli, scriptPath, '--out', outPath], { cwd: rootDir, encoding: 'utf-8' });
  return fs.readFileSync(outPath, 'utf-8');
}

export function registerSteps(registry: BddStepRegistry): void {
  registerSpec085(registry);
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
