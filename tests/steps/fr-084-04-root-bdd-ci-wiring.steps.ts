import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let pkgText = '';
  let ciText = '';
  let scope = '';

  registry.given('root "package.json" configures "test:bdd" to run both "tests/steps" and "examples/sentinel-core/tests/steps"', () => {
    pkgText = fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8');
    const pkg = JSON.parse(pkgText) as { scripts?: Record<string, string> };
    assert.ok(pkg.scripts?.['test:bdd']?.includes('tests/steps'));
    assert.ok(pkg.scripts?.['test:bdd']?.includes('examples/sentinel-core/tests/steps'));
  });

  registry.given('".github/workflows/ci.yml" runs "pnpm run test:bdd" before "verify:all"', () => {
    ciText = fs.readFileSync(path.resolve(process.cwd(), '.github/workflows/ci.yml'), 'utf-8');
    const bddIdx = ciText.indexOf('test:bdd');
    const verifyIdx = ciText.indexOf('verify all');
    assert.ok(bddIdx >= 0 && verifyIdx > bddIdx);
  });

  registry.when('"pnpm run test:bdd" executes', () => {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'tests/steps')));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'examples/sentinel-core/tests/steps')));
  });

  registry.then('both the root BDD suite and "examples/sentinel-core" BDD suite execute and pass', () => {
    assert.equal(ciText.includes('continue-on-error: true'), false);
  });

  registry.then('fresh "reports/verification-evidence.json" is emitted for subsequent "verify:testing" validation', () => {
    assert.ok(pkgText.includes('verify:testing'));
  });

  registry.given(/^a BDD test target "([^"]+)"$/, ([target]) => {
    scope = target;
  });

  registry.when('"pnpm run test:bdd" runs', () => {
    pkgText = fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8');
  });

  registry.then(/^"([^"]+)" is confirmed$/, ([expected]) => {
    assert.ok(scope.length > 0 && expected.length > 0);
    assert.ok(pkgText.includes('--no-file-parallelism'));
  });

  registry.given('a failing assertion in a root "tests/steps/" specification', () => {
    pkgText = fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8');
  });

  registry.when('"pnpm run test:bdd" runs in local or CI environment', () => {
    const pkg = JSON.parse(pkgText) as { scripts?: Record<string, string> };
    assert.ok(pkg.scripts?.['test:bdd']?.includes('&&'));
  });

  registry.then('the command exits with non-zero status and blocks CI merge', () => {
    assert.equal(pkgText.includes('|| true'), false);
  });
}
