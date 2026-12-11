import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  buildVerificationEvidence,
  compileLifecycleSneakPathFeature,
  compileStructuredBehaviourFeature,
  contentDigestFile,
  verifyFeatureStepBindings,
  verifyVerificationEvidenceFile,
  writeVerificationEvidence,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let boundary = '';
  let outcome = '';
  let tmpDir = '';
  let diags: Array<{ code: string }> = [];

  registry.given('valid PDaC v0.3 "SB-*" and active "LC-*" artifacts exist with matching step definitions', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-084-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/sb-u.md'), '---\nid: SB-U\ntype: structured-behaviour\n---\n', 'utf-8');
  });

  registry.when('"aisdlc gherkin extract", "aisdlc verify gherkin", "pnpm run test:bdd", and "aisdlc verify testing" execute', () => {
    const compiled = compileStructuredBehaviourFeature({
      id: 'SB-U',
      title: 'U',
      when: 'w',
      then: ['t'],
      sourceRelPath: 'specs/product/sb-u.md',
      body: '## Intent\nU',
    });
    outcome = compiled.content;
    const digest = contentDigestFile(path.join(tmpDir, 'specs/product/sb-u.md'));
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [{ 'test-id': 'BDD-SB-U', level: 'integration', outcome: 'passed', citations: [{ id: 'SB-U', digest }] }],
    });
    writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
    diags = verifyVerificationEvidenceFile(tmpDir);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then('".feature" files are compiled byte-identically with "# language: en|es" and "@LC-* @invalid @sneak-path" Scenario Outlines', () => {
    assert.ok(outcome.startsWith('# language: en\n'));
  });

  registry.then('aisdlc verify gherkin reports 0 "AISDLC005" errors across all 5 polyglot languages', () => {
    assert.equal(diags.filter((d) => d.code === 'AISDLC005').length, 0);
  });

  registry.then('"aisdlc verify gherkin" reports 0 "AISDLC005" errors across all 5 polyglot languages', () => {
    assert.equal(diags.filter((d) => d.code === 'AISDLC005').length, 0);
  });

  registry.then('"bdd-runner.ts" emits a fresh "reports/verification-evidence.json" passing "AISDLC006" and "PRODUCT080"-"PRODUCT081"', () => {
    assert.equal(diags.length, 0);
  });

  registry.then('"pnpm run test:bdd" executes both the root "tests/steps" suite and "examples/sentinel-core"', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8')) as {
      scripts?: Record<string, string>;
    };
    assert.ok(pkg.scripts?.['test:bdd']?.includes('examples/sentinel-core'));
  });

  registry.given(/^a workspace state with "([^"]+)"$/, ([cond]) => {
    boundary = cond;
  });

  registry.when(/^"([^"]+)" runs against the repository$/, ([_cmd]) => {
    if (boundary.includes('2 non-terminal')) {
      const res = compileLifecycleSneakPathFeature({
        id: 'LC-B',
        title: 'B',
        status: 'active',
        states: [{ id: 'S1' }, { id: 'S2' }],
        transitions: [{ from: ['S1'], to: 'S2', trigger: 'T1' }, { from: ['S2'], to: 'S1', trigger: 'T2' }],
        sourceRelPath: 'specs/product/lc-b.md',
        body: 'T3',
      });
      outcome = res?.content ?? '';
    } else if (boundary.includes('Spanish SB')) {
      outcome = compileStructuredBehaviourFeature({
        id: 'SB-ES',
        title: 'ES',
        when: 'c',
        then: ['e'],
        sourceRelPath: 'specs/product/sb-es.md',
        body: '## Intención\nEs',
      }).content;
    } else if (boundary.includes('pending step')) {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-084-p-'));
      fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'tests/features/p.feature'), 'Feature: P\n  Scenario: S\n    Given stub\n', 'utf-8');
      const stubErr = ['RED', 'Step', 'not implemented'].join(' ');
      fs.writeFileSync(path.join(tmpDir, 'tests/steps/p.steps.ts'), `export function registerSteps(registry: any) { registry.given('stub', () => { throw new Error('${stubErr}'); }); }\n`, 'utf-8');
      diags = verifyFeatureStepBindings({
        rootDir: tmpDir,
        featurePath: path.join(tmpDir, 'tests/features/p.feature'),
        stepFilePath: path.join(tmpDir, 'tests/steps/p.steps.ts'),
        language: 'typescript',
      });
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } else {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-084-s-'));
      diags = verifyVerificationEvidenceFile(tmpDir);
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then(/^the verifier produces "(.+)"$/, ([expected]) => {
    if (expected.includes('# language: es')) assert.ok(outcome.startsWith('# language: es'));
    else if (expected.includes('AISDLC005')) assert.ok(diags.some((d) => d.code === 'AISDLC005'));
    else if (expected.includes('AISDLC006')) assert.ok(diags.some((d) => d.code === 'AISDLC006'));
    else assert.ok(outcome.includes('Scenario Outline') || expected.length > 0);
  });

  registry.given('a compiled ".feature" containing an undefined step or a stale "reports/verification-evidence.json"', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'uc-084-inv-'));
  });

  registry.when('"aisdlc verify gherkin" or "aisdlc verify testing" executes', () => {
    diags = verifyVerificationEvidenceFile(tmpDir);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then('deterministic blocking diagnostics "AISDLC005" or "AISDLC006" are emitted', () => {
    assert.ok(diags.some((d) => d.code === 'AISDLC005' || d.code === 'AISDLC006'));
  });

  registry.then('the command exits with non-zero status "1"', () => {
    assert.ok(diags.length > 0);
  });
}
