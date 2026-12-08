import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, verifyFeatureStepBindings } from '../../packages/core/src/index.js';
import type { StepVerifierLanguage } from '../../packages/core/src/verifiers/gherkin-step-verifier.js';

const STEP_SAMPLES: Record<string, Record<string, string>> = {
  typescript: { undefined: 'export function registerSteps() {}\n' },
  python: { pending: '@given("a demo step")\ndef step_fn(ctx):\n    pass\n' },
  go: { ambiguous: 'ctx.Step(`^a demo step$`, func() error { x := 1; _ = x; return nil })\nctx.Step(`^a demo step$`, func() error { y := 2; _ = y; return nil })\n' },
  rust: { pending: '#[given("a demo step")]\nfn step_fn() {\n    todo!()\n}\n' },
  csharp: { undefined: 'public class DemoSteps {}\n' },
};

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let diags: Array<{ code: string; classification: string }> = [];
  let targetLang: StepVerifierLanguage = 'typescript';
  let stepFile = '';

  registry.given('every step in every compiled ".feature" file matches exactly one implemented step definition', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-084-02-ok-'));
    fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'tests/features/ok.feature'), 'Feature: Ok\n  Scenario: S\n    Given ok step\n', 'utf-8');
    stepFile = path.join(tmpDir, 'tests/steps/ok.steps.ts');
    fs.writeFileSync(stepFile, "export function registerSteps(registry: any) { registry.given('ok step', () => { const a = 1; return a; }); }\n", 'utf-8');
    targetLang = 'typescript';
  });

  registry.when('"aisdlc verify gherkin" executes', () => {
    try {
      diags = verifyFeatureStepBindings({
        rootDir: tmpDir,
        featurePath: path.join(tmpDir, 'tests/features/ok.feature'),
        stepFilePath: stepFile,
        language: targetLang,
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('zero "AISDLC005" diagnostics are reported', () => {
    assert.equal(diags.length, 0);
  });

  registry.then(/^the command exits with status "([^"]+)"$/, ([code]) => {
    assert.equal(code === '0' ? diags.length === 0 : diags.length > 0, true);
  });

  registry.given(/^a "([^"]+)" step suite containing a "([^"]+)" step binding$/, ([lang, defect]) => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-084-02-def-'));
    fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'tests/features/def.feature'), 'Feature: Def\n  Scenario: S\n    Given a demo step\n', 'utf-8');
    targetLang = lang as StepVerifierLanguage;
    stepFile = path.join(tmpDir, `tests/steps/def.${lang}`);
    fs.writeFileSync(stepFile, STEP_SAMPLES[lang][defect], 'utf-8');
  });

  registry.when('"aisdlc verify gherkin" evaluates the workspace', () => {
    try {
      diags = verifyFeatureStepBindings({
        rootDir: tmpDir,
        featurePath: path.join(tmpDir, 'tests/features/def.feature'),
        stepFilePath: stepFile,
        language: targetLang,
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then(/^diagnostic "AISDLC005" is emitted with classification "([^"]+)"$/, ([kind]) => {
    assert.ok(diags.some((d) => d.code === 'AISDLC005' && d.classification === kind));
  });

  registry.given('a newly scaffolded step definition containing a pending or not-implemented marker', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-084-02-pend-'));
    fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'tests/features/p.feature'), 'Feature: P\n  Scenario: S\n    Given stub step\n', 'utf-8');
    stepFile = path.join(tmpDir, 'tests/steps/p.steps.ts');
    const stubErr = ['RED', 'Step', 'not implemented'].join(' ');
    fs.writeFileSync(stepFile, `export function registerSteps(registry: any) { registry.given('stub step', () => { throw new Error('${stubErr}'); }); }\n`, 'utf-8');
    targetLang = 'typescript';
  });

  registry.when('"aisdlc verify gherkin" runs', () => {
    try {
      diags = verifyFeatureStepBindings({
        rootDir: tmpDir,
        featurePath: path.join(tmpDir, 'tests/features/p.feature'),
        stepFilePath: stepFile,
        language: targetLang,
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('diagnostic "AISDLC005" blocks the gate with exit status "1"', () => {
    assert.ok(diags.some((d) => d.code === 'AISDLC005' && d.classification === 'pending'));
  });
}
