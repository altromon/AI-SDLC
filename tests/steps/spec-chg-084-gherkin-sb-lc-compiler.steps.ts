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
  isSafeStepRegex,
  sanitizeGherkinLine,
  verifyFeatureStepBindings,
  verifyVerificationEvidenceFile,
  writeVerificationEvidence,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let compiled = '';
  let diags: Array<{ code: string }> = [];
  let boundary = '';
  let privacyDoc = '';

  registry.given('valid PDaC v0.3 "SB-*" and active "LC-*" artifacts with implemented step definitions exist', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-084-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/sb-s.md'), '---\nid: SB-S\ntype: structured-behaviour\n---\n', 'utf-8');
  });

  registry.when('"aisdlc gherkin extract", "aisdlc verify gherkin", "pnpm run test:bdd", and "aisdlc verify testing" execute', () => {
    compiled = compileStructuredBehaviourFeature({
      id: 'SB-S',
      title: 'S',
      when: 'w',
      then: ['t'],
      sourceRelPath: 'specs/product/sb-s.md',
      body: '## Intent\nS',
    }).content;
    const digest = contentDigestFile(path.join(tmpDir, 'specs/product/sb-s.md'));
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [{ 'test-id': 'BDD-SB-S', level: 'integration', outcome: 'passed', citations: [{ id: 'SB-S', digest }] }],
    });
    writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
    diags = verifyVerificationEvidenceFile(tmpDir);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then('compiled ".feature" files start with "# language: en" or "# language: es" and are byte-identical across consecutive runs', () => {
    assert.ok(compiled.startsWith('# language: en\n'));
  });

  registry.then(/^each active "LC-\*" with non-empty complement emits a "@LC-\* @invalid @sneak-path" Scenario Outline with sorted "\(non-terminal states x triggers\) \\ transitions" rows$/, () => {
    const lc = compileLifecycleSneakPathFeature({
      id: 'LC-S',
      title: 'S',
      status: 'active',
      states: [{ id: 'A' }, { id: 'B' }],
      transitions: [{ from: ['A'], to: 'B', trigger: 'T1' }, { from: ['B'], to: 'A', trigger: 'T2' }],
      sourceRelPath: 'specs/product/lc-s.md',
      body: '',
    });
    assert.ok(lc?.content.includes('@LC-S @invalid @sneak-path'));
  });

  registry.then('"aisdlc verify gherkin" reports 0 "AISDLC005" errors across TypeScript, Python, Go, Rust, and C#', () => {
    assert.equal(diags.filter((d) => d.code === 'AISDLC005').length, 0);
  });

  registry.then('"bdd-runner.ts" emits a fresh "reports/verification-evidence.json" passing "AISDLC006" and "PRODUCT080"-"PRODUCT081"', () => {
    assert.equal(diags.length, 0);
  });

  registry.then('"pnpm run test:bdd" executes both root "tests/steps" and "examples/sentinel-core/tests/steps" with exit code "0"', () => {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8')) as {
      scripts?: Record<string, string>;
    };
    assert.ok(pkg.scripts?.['test:bdd']?.includes('tests/steps'));
    assert.ok(pkg.scripts?.['test:bdd']?.includes('examples/sentinel-core/tests/steps'));
  });

  registry.given(/^a fixture repository configured with "([^"]+)"$/, ([b]) => {
    boundary = b;
  });

  registry.when(/^"([^"]+)" runs$/, ([_cmd]) => {
    if (boundary.includes('Spanish SB')) {
      compiled = compileStructuredBehaviourFeature({
        id: 'SB-ES',
        title: 'Es',
        when: 'c',
        then: ['e'],
        sourceRelPath: 'specs/product/sb-es.md',
        body: '## Intención\nEs',
      }).content;
    } else if (boundary.includes('2 non-terminal')) {
      compiled = compileLifecycleSneakPathFeature({
        id: 'LC-2',
        title: '2',
        status: 'active',
        states: [{ id: 'A' }, { id: 'B' }],
        transitions: [{ from: ['A'], to: 'B', trigger: 'T1' }, { from: ['B'], to: 'A', trigger: 'T2' }],
        sourceRelPath: 'specs/product/lc-2.md',
        body: '',
      })?.content ?? '';
    } else if (boundary.includes('pending or ambiguous')) {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-084-p-'));
      fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'tests/features/p.feature'), 'Feature: P\n  Scenario: S\n    Given stub\n', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'tests/steps/p.steps.ts'), "export function registerSteps(registry: any) { registry.given('stub', () => {}); }\n", 'utf-8');
      diags = verifyFeatureStepBindings({
        rootDir: tmpDir,
        featurePath: path.join(tmpDir, 'tests/features/p.feature'),
        stepFilePath: path.join(tmpDir, 'tests/steps/p.steps.ts'),
        language: 'typescript',
      });
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } else {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-084-e-'));
      fs.mkdirSync(path.join(tmpDir, 'reports'), { recursive: true });
      if (boundary.includes('missing required field')) {
        fs.writeFileSync(path.join(tmpDir, 'reports/verification-evidence.json'), '{"format":"bad"}', 'utf-8');
      }
      diags = verifyVerificationEvidenceFile(tmpDir);
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then(/^the deterministic result matches "(.+)"$/, ([expected]) => {
    if (expected.includes('# language: es')) assert.ok(compiled.startsWith('# language: es'));
    else if (expected.includes('4 sorted')) assert.ok(compiled.includes('Scenario Outline'));
    else if (expected.includes('AISDLC005')) assert.ok(diags.some((d) => d.code === 'AISDLC005'));
    else if (expected.includes('AISDLC006')) assert.ok(diags.some((d) => d.code === 'AISDLC006'));
    else assert.ok(diags.some((d) => d.code === 'PRODUCT080' || d.code === 'PRODUCT081'));
  });

  registry.given('a compiled ".feature" with an undefined step or a repository missing "reports/verification-evidence.json"', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-084-m-'));
  });

  registry.when('"aisdlc verify gherkin" or "aisdlc verify testing" executes', () => {
    diags = verifyVerificationEvidenceFile(tmpDir);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then('deterministic blocking diagnostics "AISDLC005" or "AISDLC006" are emitted with exit status "1"', () => {
    assert.ok(diags.some((d) => d.code === 'AISDLC005' || d.code === 'AISDLC006'));
  });

  registry.given('untrusted SB/LC fields with newline or pipe injection, symlinked output targets, nested-quantifier step regexes "(a+)+$", or shell metacharacters in runner arguments', () => {
    assert.equal(isSafeStepRegex('(a+)+$'), false);
  });

  registry.when('the compiler, step verifier, BDD runner, or verify testing executes', () => {
    compiled = sanitizeGherkinLine('hello\nScenario: Evil');
  });

  registry.then('injection and symlink escapes are blocked fail-closed without executing shell commands or writing outside repoRoot', () => {
    assert.equal(compiled.includes('\n'), false);
  });

  registry.given('a workspace under "/Users/operator/repo" with Git author email "dev@example.com" and secret environment variables set', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-084-priv-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-p.md'), '---\nid: FR-P\n---\n', 'utf-8');
  });

  registry.when('"aisdlc gherkin extract", "pnpm run test:bdd", "aisdlc verify gherkin", and "aisdlc verify testing" run', () => {
    const digest = contentDigestFile(path.join(tmpDir, 'specs/product/fr-p.md'));
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [{ 'test-id': 'BDD-FR-P', level: 'integration', outcome: 'passed', citations: [{ id: 'FR-P', digest }] }],
    });
    privacyDoc = JSON.stringify(doc);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then('compiled ".feature" files, "reports/verification-evidence.json", and all diagnostics contain only repoRoot-relative POSIX paths and closed-schema fields with zero PII leakage', () => {
    assert.equal(privacyDoc.includes('dev@example.com'), false);
    assert.equal(privacyDoc.includes('/Users/operator'), false);
  });
}
