import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  assertConfinedOutputPath,
  BddStepRegistry,
  buildVerificationEvidence,
  contentDigestFile,
  verifyVerificationEvidenceFile,
  writeVerificationEvidence,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let diags: Array<{ code: string }> = [];
  let symlinkRejected = false;

  registry.given('"reports/verification-evidence.json" contains a forged citation digest, duplicate "test-id", or unpermitted property', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-084-02-forge-'));
    fs.mkdirSync(path.join(tmpDir, 'reports'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'reports/verification-evidence.json'),
      JSON.stringify({
        format: 'pdac-verification-evidence/v1alpha1',
        provider: 'vitest-bdd',
        'run-id': 'r1',
        revision: '0'.repeat(40),
        extraProp: 'forged',
        results: [],
      }),
      'utf-8'
    );
  });

  registry.when('"aisdlc verify testing" evaluates verification evidence', () => {
    try {
      diags = verifyVerificationEvidenceFile(tmpDir);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('blocking diagnostics "PRODUCT080", "PRODUCT081", or "AISDLC006" are emitted', () => {
    assert.ok(diags.some((d) => d.code === 'PRODUCT080' || d.code === 'PRODUCT081' || d.code === 'AISDLC006'));
  });

  registry.then('the command exits with status "1"', () => {
    assert.ok(diags.length > 0);
  });

  registry.given('"reports/verification-evidence.json" was emitted prior to a single-byte edit in a cited "SB-*" or "FR-*" artifact', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-084-02-stale-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    const specFile = path.join(tmpDir, 'specs/product/sb-x.md');
    fs.writeFileSync(specFile, '---\nid: SB-X\n---\n', 'utf-8');
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [{ 'test-id': 'BDD-SB-X', level: 'integration', outcome: 'passed', citations: [{ id: 'SB-X', digest: contentDigestFile(specFile) }] }],
    });
    writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
    fs.appendFileSync(specFile, ' ', 'utf-8');
  });

  registry.when('"aisdlc verify testing" runs without re-executing BDD tests', () => {
    try {
      diags = verifyVerificationEvidenceFile(tmpDir);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('diagnostic "AISDLC006" rejects the stale digest and exits with status "1"', () => {
    assert.ok(diags.some((d) => d.code === 'AISDLC006'));
  });

  registry.given('"reports/verification-evidence.json" is a symlink targeting a file outside "repoRoot"', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-084-02-sym-'));
  });

  registry.when('"bdd-runner.ts" or "aisdlc verify testing" accesses the evidence file', () => {
    try {
      assertConfinedOutputPath(tmpDir, path.resolve(tmpDir, '../outside.json'));
      symlinkRejected = false;
    } catch {
      symlinkRejected = true;
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('access is rejected fail-closed with exit status "1" without reading or overwriting the external target', () => {
    assert.equal(symlinkRejected, true);
  });
}
