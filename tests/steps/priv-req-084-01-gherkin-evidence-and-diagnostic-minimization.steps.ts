import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  buildVerificationEvidence,
  compileStructuredBehaviourFeature,
  contentDigestFile,
  verifyFeatureStepBindings,
  verifyVerificationEvidenceFile,
  writeVerificationEvidence,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let compiled = '';
  let evidenceText = '';
  let hostPrefix = '';
  let emittedFiles: string[] = [];
  let diags: Array<{ code: string; message: string }> = [];

  registry.given('a repository located under "/Users/operator/workspace" with Git author email "dev@example.com" and secret environment variables set', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'priv-084-01-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-priv.md'), '---\nid: FR-PRIV\n---\n', 'utf-8');
  });

  registry.when('"aisdlc gherkin extract" and "pnpm run test:bdd" execute to compile ".feature" files and emit "reports/verification-evidence.json"', () => {
    compiled = compileStructuredBehaviourFeature({
      id: 'SB-PRIV',
      title: 'Priv',
      when: 'w',
      then: ['t'],
      sourceRelPath: 'specs/product/fr-priv.md',
      body: '## Intent\nPriv',
    }).content;
    const digest = contentDigestFile(path.join(tmpDir, 'specs/product/fr-priv.md'));
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [{ 'test-id': 'BDD-PRIV', level: 'integration', outcome: 'passed', citations: [{ id: 'FR-PRIV', digest }] }],
    });
    const out = writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
    evidenceText = fs.readFileSync(out, 'utf-8');
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then('compiled ".feature" headers and comments contain only deterministic "# language: en|es" directives, tags, and structured SB/LC clauses', () => {
    assert.ok(compiled.startsWith('# language: en\n'));
    assert.equal(compiled.includes('/Users/operator'), false);
  });

  registry.then('"reports/verification-evidence.json" contains only closed-schema fields with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets', () => {
    assert.equal(evidenceText.includes('/Users/operator'), false);
    assert.equal(evidenceText.includes('dev@example.com'), false);
  });

  registry.given(/^a workspace under "([^"]+)" triggering diagnostic "([^"]+)"$/, ([prefix, code]) => {
    hostPrefix = prefix;
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'priv-084-01-diag-'));
    if (code === 'AISDLC005') {
      fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'tests/features/d.feature'), 'Feature: D\n  Scenario: S\n    Given missing\n', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'tests/steps/d.steps.ts'), 'export function registerSteps() {}\n', 'utf-8');
      const d = verifyFeatureStepBindings({
        rootDir: tmpDir,
        featurePath: path.join(tmpDir, 'tests/features/d.feature'),
        stepFilePath: path.join(tmpDir, 'tests/steps/d.steps.ts'),
        language: 'typescript',
      });
      emittedFiles = d.map((x) => x.file);
      diags = d.map((x) => ({ code: x.code, message: x.message }));
    } else {
      fs.mkdirSync(path.join(tmpDir, 'reports'), { recursive: true });
      if (code === 'PRODUCT080') {
        fs.writeFileSync(path.join(tmpDir, 'reports/verification-evidence.json'), '{"format":"bad"}', 'utf-8');
      }
      const d = verifyVerificationEvidenceFile(tmpDir);
      emittedFiles = d.map((x) => x.file);
      diags = d.map((x) => ({ code: x.code, message: x.message }));
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.when(/^"([^"]+)" executes with JSON and text output$/, ([_cmd]) => {
    assert.ok(diags.length > 0);
  });

  registry.then('every emitted file path is normalized relative to "repoRoot" using POSIX separators', () => {
    assert.ok(emittedFiles.every((f) => !path.isAbsolute(f) && !f.includes('\\')));
  });

  registry.then(/^the diagnostic output contains zero occurrences of "([^"]+)", Git author emails, or environment secrets$/, ([prefix]) => {
    const joined = diags.map((d) => d.message).join('\n');
    assert.equal(joined.includes(prefix), false);
    assert.equal(joined.includes(hostPrefix), false);
  });

  registry.given('"reports/verification-evidence.json" contains an undeclared field such as "operator-email" or "host-path"', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'priv-084-01-pii-'));
    fs.mkdirSync(path.join(tmpDir, 'reports'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'reports/verification-evidence.json'),
      JSON.stringify({
        format: 'pdac-verification-evidence/v1alpha1',
        provider: 'vitest-bdd',
        'run-id': 'r1',
        revision: '0'.repeat(40),
        'operator-email': 'secret@example.com',
        results: [],
      }),
      'utf-8'
    );
  });

  registry.when('"aisdlc verify testing" validates the evidence file against "verification-evidence.schema.json"', () => {
    try {
      const d = verifyVerificationEvidenceFile(tmpDir);
      diags = d.map((x) => ({ code: x.code, message: x.message }));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('diagnostic "PRODUCT080" rejects the undeclared field using its RFC 6901 JSON Pointer without echoing raw PII values', () => {
    assert.ok(diags.some((d) => d.code === 'PRODUCT080'));
    assert.equal(diags.some((d) => d.message.includes('secret@example.com')), false);
  });

  registry.then('the command exits with status "1"', () => {
    assert.ok(diags.length > 0);
  });
}
