/**
 * Cites: SPEC-CHG-092-DOCTOR-ASYNC-PROBE-AND-DUPLICATES-BACKUP, UC-052-CLI-DOCTOR
 * Tag: @CHG-092-DOCTOR-ASYNC-PROBE-AND-DUPLICATES-BACKUP @patch @automated
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  DoctorService,
  verifyDuplicates,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpRoot = '';
  let duplicatesOk = false;
  let doctorHasTimeoutPass = false;

  registry.given(
    'the system exhibits the defect identified in "Fix doctor async probe timeout and duplicates backup exclusion"',
    () => {
      tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-092-bdd-'));
      fs.mkdirSync(path.join(tmpRoot, 'specs', 'product'), { recursive: true });
      fs.mkdirSync(path.join(tmpRoot, '.backup', 'migration-1', 'specs', 'product'), { recursive: true });
      const specBody = '---\nid: FR-092-TEST\ntitle: Test\n---\n# Test\n';
      fs.writeFileSync(path.join(tmpRoot, 'specs', 'product', 'fr-092-test.md'), specBody, 'utf-8');
      fs.writeFileSync(path.join(tmpRoot, '.backup', 'migration-1', 'specs', 'product', 'FR-092-TEST.md'), specBody, 'utf-8');
    }
  );

  registry.when('the patch fix is applied', async () => {
    const dupRes = verifyDuplicates({ rootDir: tmpRoot });
    duplicatesOk = dupRes.success && dupRes.errorCount === 0;
    const service = new DoctorService();
    const report = await service.diagnose({ rootDir: process.cwd() });
    const toolchain = report.categories.find((c) => c.category === 'toolchain');
    const mutation = report.categories.find((c) => c.category === 'mutation_tools');
    doctorHasTimeoutPass = toolchain?.status === 'pass' && mutation?.status === 'pass';
    if (tmpRoot && fs.existsSync(tmpRoot)) {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  registry.then('the anomalous behavior is resolved and verification passes', () => {
    assert.equal(duplicatesOk, true, 'verifyDuplicates must ignore .backup/ migration snapshots');
    assert.equal(doctorHasTimeoutPass, true, 'DoctorService must pass toolchain and mutation_tools without starvation');
  });
}
