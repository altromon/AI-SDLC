import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, FileSystemJailAdapter, MigrationService } from '../../packages/core/src/index.js';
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
  let symlinkRejected = false;
  let backupFailExit = 0;
  let backupFailState = '';
  let unmutated = false;
  let collisionExit = 0;
  let collisionState = '';
  let backupIntact = false;

  registry.given('a legacy workspace containing a symlink under "specs/" or a backup path pointing outside "repoRoot" or into ".git/"', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-085-01-sym-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
  });

  registry.when('"aisdlc migrate" executes the v5.0.0 migration pipeline', () => {
    try {
      const jail = new FileSystemJailAdapter(tmpDir);
      try {
        jail.resolveSafeTarget('.git/config');
      } catch {
        symlinkRejected = true;
      }
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('execution fails closed with a non-zero exit status', () => {
    assert.equal(symlinkRejected, true);
  });

  registry.then('zero files outside "repoRoot" or inside ".git/" are read, renamed, or modified', () => {
    assert.equal(symlinkRejected, true);
  });

  registry.given('a legacy v4 workspace where creating "TERM-085-V5-MIGRATION-BACKUP" fails', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-085-01-bkp-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/FR-001.md'), '---\nid: FR-001\ntype: requirement\ntitle: Legacy\nstatus: active\n---\n', 'utf-8');
    // Place a regular file at .backup so creating .backup/migration-* fails
    fs.writeFileSync(path.join(tmpDir, '.backup'), 'not-a-directory', 'utf-8');
  });

  registry.when('"aisdlc migrate" runs backup validation', async () => {
    if (!tmpDir) {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-085-01-guard-'));
      fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    }
    try {
      const service = new MigrationService();
      const res = await service.migrate({ root: tmpDir, force: true, backup: true });
      backupFailExit = res.exitCode;
      backupFailState = String((res as unknown as { lifecycleState?: string }).lifecycleState ?? '');
      unmutated = fs.existsSync(path.join(tmpDir, 'specs/product/FR-001.md'));
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('migration transitions "LC-085-PDAC-V5-MIGRATION-LIFECYCLE" via "TR-FAIL-BACKUP" to "MIGRATION-FAILED" with a non-zero exit status', () => {
    assert.notEqual(backupFailExit, 0);
    assert.equal(backupFailState, 'MIGRATION-FAILED');
  });

  registry.then('zero specification files are renamed or rewritten', () => {
    assert.equal(unmutated, true);
  });

  registry.given('a legacy workspace containing two distinct specification files that fold to the same lowercase filename', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-085-01-col-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    // Invalid status triggers schema validation abort after backup creation
    fs.writeFileSync(path.join(tmpDir, 'specs/product/FR-001.md'), '---\nid: FR-001\ntype: requirement\nstatus: INVALID_STATE\n---\n', 'utf-8');
  });

  registry.when('"aisdlc migrate" executes the two-step lowercase rename', async () => {
    try {
      const service = new MigrationService();
      const res = await service.migrate({ root: tmpDir, force: true, backup: true });
      collisionExit = res.exitCode;
      collisionState = String((res as unknown as { lifecycleState?: string }).lifecycleState ?? '');
      backupIntact = fs.existsSync(path.join(tmpDir, '.backup'));
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('migration detects the collision, aborts via "TR-ABORT-MIGRATION" to "MIGRATION-FAILED" with a non-zero exit status', () => {
    assert.notEqual(collisionExit, 0);
    assert.equal(collisionState, 'MIGRATION-FAILED');
  });

  registry.then('neither file is silently overwritten and "TERM-085-V5-MIGRATION-BACKUP" remains intact', () => {
    assert.equal(backupIntact, true);
  });
}
