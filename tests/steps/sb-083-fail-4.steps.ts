import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, evaluatePdacV5Ratchet } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let violationCount = 0;

  registry.given('a pdac-v5-ratchet.json file containing an ID absent from the compiled ReadonlySet or Git base', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-083-fail-4-'));
    fs.writeFileSync(
      path.join(tmpDir, 'pdac-v5-ratchet.json'),
      JSON.stringify({ schemaVersion: '1.0', exemptions: ['FR-NON-EXISTENT-999'] }, null, 2),
      'utf-8'
    );
  });

  registry.when('evaluatePdacV5Ratchet evaluates the ratchet', () => {
    try {
      const res = evaluatePdacV5Ratchet({ rootDir: tmpDir });
      violationCount = res.ratchetViolations.length;
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('a ratchet violation is emitted and verify:all exits with 1', () => {
    assert.ok(violationCount > 0);
  });
}
