import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  buildVerificationEvidence,
  verifyVerificationEvidenceFile,
  writeVerificationEvidence,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let codes: string[] = [];

  registry.given('an emitted reports/verification-evidence.json whose cited artifact digest is stale or whose payload violates verification-evidence.schema.json', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-084-fail-3-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-stale.md'), '---\nid: FR-STALE\n---\n', 'utf-8');
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [
        {
          'test-id': 'BDD-FR-STALE',
          level: 'integration',
          outcome: 'passed',
          citations: [{ id: 'FR-STALE', digest: `sha256:${'a'.repeat(64)}` }],
        },
      ],
    });
    writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
  });

  registry.when('aisdlc verify testing validates verification evidence', () => {
    try {
      codes = verifyVerificationEvidenceFile(tmpDir).map((d) => d.code);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('evidence transitions to STALE-OR-INVALID with AISDLC006 or PRODUCT080-PRODUCT081 diagnostics', () => {
    assert.ok(codes.some((c) => c === 'AISDLC006' || c === 'PRODUCT080' || c === 'PRODUCT081'));
  });

  registry.then('verification exits with status 1', () => {
    assert.ok(codes.length > 0);
  });
}
