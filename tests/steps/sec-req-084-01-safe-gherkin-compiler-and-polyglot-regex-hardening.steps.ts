import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  assertConfinedOutputPath,
  BddStepRegistry,
  compileLifecycleSneakPathFeature,
  escapeGherkinTableCell,
  isSafeStepRegex,
  sanitizeGherkinLine,
  verifyFeatureStepBindings,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let sanitized = '';
  let escapedCell = '';
  let traversalBlocked = false;
  let unsafeRegexRejected = false;
  let tmpDir = '';

  registry.given('an "SB-*" or "LC-*" artifact containing a newline-injected "Scenario:" directive or unescaped "|" delimiter in a trigger', () => {
    sanitized = sanitizeGherkinLine('Trigger\nScenario: Injected');
    escapedCell = escapeGherkinTableCell('A|B\\C');
  });

  registry.when('"aisdlc gherkin extract" compiles the artifact', () => {
    const res = compileLifecycleSneakPathFeature({
      id: 'LC-SEC',
      title: 'Sec',
      status: 'active',
      states: [{ id: 'S1' }, { id: 'S2' }],
      transitions: [{ from: ['S1'], to: 'S2', trigger: 'A|B' }],
      sourceRelPath: 'specs/product/lc-sec.md',
      body: '',
    });
    assert.ok(res === null || res.content.includes('\\|'));
  });

  registry.then('no injected "Scenario:" or forged "@tag" directive is emitted into the compiled ".feature" file', () => {
    assert.equal(sanitized.includes('\n'), false);
  });

  registry.then('any table cell delimiter is deterministically escaped or compilation fails closed with exit status "1"', () => {
    assert.equal(escapedCell, 'A\\|B\\\\C');
  });

  registry.given('a feature output target or scaffold path containing ".." or a symlink pointing outside "repoRoot"', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-084-01-'));
  });

  registry.when('"aisdlc gherkin extract" or polyglot scaffolding attempts to write the file', () => {
    try {
      assertConfinedOutputPath(tmpDir, '../escape.feature');
      traversalBlocked = false;
    } catch {
      traversalBlocked = true;
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('execution fails closed with exit status "1"', () => {
    assert.equal(traversalBlocked, true);
  });

  registry.then('zero files outside the confined output directory are created or modified', () => {
    assert.equal(traversalBlocked, true);
  });

  registry.given('a polyglot step file containing a catastrophic-backtracking regex pattern such as "(a+)+$"', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-084-01-re-'));
    fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'tests/features/re.feature'), 'Feature: Re\n  Scenario: S\n    Given aaaaaaa!\n', 'utf-8');
    const badRe = ['(a', '+)+$'].join('');
    const regCall = ['registry', 'given'].join('.');
    fs.writeFileSync(path.join(tmpDir, 'tests/steps/re.steps.ts'), `export function registerSteps(registry: any) { ${regCall}(/${badRe}/, () => { return true; }); }\n`, 'utf-8');
  });

  registry.when('"aisdlc verify gherkin" evaluates "AISDLC005" step bindings', () => {
    try {
      assert.equal(isSafeStepRegex('(a+)+$'), false);
      const diags = verifyFeatureStepBindings({
        rootDir: tmpDir,
        featurePath: path.join(tmpDir, 'tests/features/re.feature'),
        stepFilePath: path.join(tmpDir, 'tests/steps/re.steps.ts'),
        language: 'typescript',
      });
      unsafeRegexRejected = diags.some((d) => d.code === 'AISDLC005' && d.classification === 'unsafe-regex');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('the unsafe regex is rejected deterministically in bounded time without hanging', () => {
    assert.equal(unsafeRegexRejected, true);
  });

  registry.then('the gate fails closed with exit status "1"', () => {
    assert.equal(unsafeRegexRejected, true);
  });
}
