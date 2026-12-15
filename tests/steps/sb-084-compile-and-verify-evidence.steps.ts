import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  buildVerificationEvidence,
  checkGherkinInSync,
  contentDigestFile,
  extractGherkinFeatures,
  verifyVerificationEvidenceFile,
  writeVerificationEvidence,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let compiledFirst = '';
  let compiledSecond = '';
  let syncClean = false;
  let evidenceDiags = 0;

  registry.given('valid SB-* and active LC-* artifacts with matching polyglot step definitions', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-084-compile-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/sb-demo.md'),
      [
        '---',
        'id: SB-DEMO-01',
        'type: structured-behaviour',
        'title: Demo SB',
        'illustrates: FR-DEMO-01',
        'given:',
        '  - a demo state',
        'when: demo runs',
        'then:',
        '  - demo passes',
        '---',
        '# SB-DEMO-01',
      ].join('\n'),
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'tests/steps/sb-demo-01.steps.ts'),
      [
        'export function registerSteps(registry: any) {',
        "  registry.given('a demo state', () => { const ok = true; return ok; });",
        "  registry.when('demo runs', () => { const ok = true; return ok; });",
        "  registry.then('demo passes', () => { const ok = true; return ok; });",
        '}',
      ].join('\n'),
      'utf-8'
    );
  });

  registry.given('an emitted reports/verification-evidence.json with fresh raw-LF SHA-256 citation digests', () => {
    const sbPath = path.join(tmpDir, 'specs/product/sb-demo.md');
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [
        {
          'test-id': 'BDD-SB-DEMO-01',
          level: 'integration',
          outcome: 'passed',
          citations: [{ id: 'SB-DEMO-01', digest: contentDigestFile(sbPath) }],
        },
      ],
    });
    writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
  });

  registry.when('aisdlc gherkin extract, aisdlc verify gherkin, and aisdlc verify testing run', () => {
    try {
      extractGherkinFeatures({ rootDir: tmpDir });
      compiledFirst = fs.readFileSync(path.join(tmpDir, 'tests/features/sb-demo-01.feature'), 'utf-8');
      extractGherkinFeatures({ rootDir: tmpDir });
      compiledSecond = fs.readFileSync(path.join(tmpDir, 'tests/features/sb-demo-01.feature'), 'utf-8');
      const sync = checkGherkinInSync({ rootDir: tmpDir });
      syncClean = sync.inSync && sync.stepBindingIssues.length === 0;
      evidenceDiags = verifyVerificationEvidenceFile(tmpDir).length;
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('compiled .feature files are byte-identical with', () => {
    assert.equal(compiledFirst, compiledSecond);
    assert.ok(compiledFirst.startsWith('# language: en\n'));
  });

  registry.then('verify gherkin reports zero AISDLC005 diagnostics across TypeScript, Python, Go, Rust, and C#', () => {
    assert.equal(syncClean, true);
  });

  registry.then('verify testing transitions evidence to VERIFIED with zero AISDLC006 or PRODUCT080-PRODUCT081 errors', () => {
    assert.equal(evidenceDiags, 0);
  });
}
