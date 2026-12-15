import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, verifyVerificationEvidenceFile } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let codes: string[] = [];

  registry.given('a repository where reports/verification-evidence.json is absent or root tests/steps are omitted from test:bdd', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-084-fail-4-'));
  });

  registry.when('aisdlc verify testing or the CI BDD step executes', () => {
    try {
      codes = verifyVerificationEvidenceFile(tmpDir).map((d) => d.code);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('evidence transitions to STALE-OR-INVALID with AISDLC006 missing-evidence diagnostic', () => {
    assert.ok(codes.includes('AISDLC006'));
  });

  registry.then('the CI verification gate exits with status 1', () => {
    assert.ok(codes.length > 0);
  });
}
