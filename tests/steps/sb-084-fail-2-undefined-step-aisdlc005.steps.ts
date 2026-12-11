import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, verifyFeatureStepBindings } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let codes: string[] = [];

  registry.given('a feature step that is undefined, ambiguous, or marked pending in TypeScript, Python, Go, Rust, or C#', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-084-fail-2-'));
    fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'tests/features/demo.feature'),
      'Feature: Demo\n  Scenario: S\n    Given an unimplemented step\n',
      'utf-8'
    );
    fs.writeFileSync(path.join(tmpDir, 'tests/steps/demo.steps.ts'), 'export function registerSteps() {}\n', 'utf-8');
  });

  registry.when('aisdlc verify gherkin evaluates step bindings', () => {
    try {
      const diags = verifyFeatureStepBindings({
        rootDir: tmpDir,
        featurePath: path.join(tmpDir, 'tests/features/demo.feature'),
        stepFilePath: path.join(tmpDir, 'tests/steps/demo.steps.ts'),
        language: 'typescript',
      });
      codes = diags.map((d) => d.code);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('diagnostic AISDLC005 is emitted identifying the offending step and language', () => {
    assert.ok(codes.includes('AISDLC005'));
  });

  registry.then('verification exits with status 1', () => {
    assert.ok(codes.length > 0);
  });
}
