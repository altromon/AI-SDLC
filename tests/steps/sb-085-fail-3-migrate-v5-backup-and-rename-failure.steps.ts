import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, MigrationService } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let migrationExit = 0;
  let lifecycleState = '';
  let backupExists = false;

  registry.given('a legacy v4 workspace with a filename collision during two-step lowercase renaming or an unmigratable legacy frontmatter artifact after backup creation', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-085-fail3-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/FR-001.md'), '---\nid: FR-001\ntype: functional-requirement\nstatus: INVALID_STATE\n---\n', 'utf-8');
  });

  registry.when('aisdlc migrate executes the v5.0.0 upgrade pipeline', async () => {
    try {
      const service = new MigrationService();
      const res = await service.migrate({ root: tmpDir, force: true, backup: true });
      migrationExit = res.exitCode;
      lifecycleState = String((res as unknown as { lifecycleState?: string }).lifecycleState ?? '');
      backupExists = fs.existsSync(path.join(tmpDir, '.backup'));
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('migration transitions LC-085-PDAC-V5-MIGRATION-LIFECYCLE to MIGRATION-FAILED and exits with a non-zero status', () => {
    assert.notEqual(migrationExit, 0);
    assert.equal(lifecycleState, 'MIGRATION-FAILED');
  });

  registry.then('the automatic TERM-085-V5-MIGRATION-BACKUP snapshot remains intact on disk for deterministic recovery', () => {
    assert.equal(backupExists, true);
  });
}
