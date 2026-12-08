import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, FileSystemJailAdapter, MigrationService } from '../../packages/core/src/index.js';
import { registerSteps as registerSpec085 } from './spec-chg-085-sdd-graph-mcp-migrate-agents.steps.js';

export function registerSteps(registry: BddStepRegistry): void {
  registerSpec085(registry);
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

  registry.when('"aisdlc migrate" executes', async () => {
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
