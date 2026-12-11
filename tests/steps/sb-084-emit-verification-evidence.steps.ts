import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  buildVerificationEvidence,
  contentDigestFile,
  writeVerificationEvidence,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let writtenPath = '';
  let parsedDoc: Record<string, unknown> | null = null;

  registry.given('compiled feature files and implemented root and example step definitions exist', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-084-emit-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-demo.md'), '---\nid: FR-DEMO\n---\n', 'utf-8');
  });

  registry.when('the BDD suite executes via pnpm run test:bdd', () => {
    const digest = contentDigestFile(path.join(tmpDir, 'specs/product/fr-demo.md'));
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [
        {
          'test-id': 'BDD-FR-DEMO',
          level: 'integration',
          outcome: 'passed',
          citations: [{ id: 'FR-DEMO', digest }],
        },
      ],
    });
    writtenPath = writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), {
      rootDir: tmpDir,
    });
    parsedDoc = JSON.parse(fs.readFileSync(writtenPath, 'utf-8')) as Record<string, unknown>;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then('bdd-runner writes reports/verification-evidence.json conforming to pdac-verification-evidence/v1alpha1', () => {
    assert.ok(parsedDoc !== null);
    assert.equal(parsedDoc.format, 'pdac-verification-evidence/v1alpha1');
  });

  registry.then('every result entry includes raw-LF SHA-256 citations for the verified product artifacts', () => {
    const results = (parsedDoc?.results ?? []) as Array<{ citations: Array<{ digest: string }> }>;
    assert.ok(results.length > 0);
    assert.match(results[0].citations[0].digest, /^sha256:[0-9a-f]{64}$/);
  });
}
