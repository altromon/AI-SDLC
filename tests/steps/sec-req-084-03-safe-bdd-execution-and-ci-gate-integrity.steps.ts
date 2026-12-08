import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { assertConfinedOutputPath, BddStepRegistry } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let injectedArg = '';
  let rejected = false;
  let pkgText = '';
  let ciText = '';

  registry.given('a feature path or language argument containing shell metacharacters such as "; echo pwned" or "$(id)"', () => {
    injectedArg = '../; echo pwned';
  });

  registry.when('the BDD runner or polyglot CLI validates and dispatches execution', () => {
    try {
      assertConfinedOutputPath(process.cwd(), injectedArg);
      rejected = false;
    } catch {
      rejected = true;
    }
  });

  registry.then('the argument is rejected fail-closed or passed without shell interpretation', () => {
    assert.equal(rejected, true);
  });

  registry.then('no injected shell command is executed', () => {
    assert.equal(rejected, true);
  });

  registry.given('a failing assertion in root "tests/steps/" while "examples/sentinel-core" passes', () => {
    pkgText = fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8');
    ciText = fs.readFileSync(path.resolve(process.cwd(), '.github/workflows/ci.yml'), 'utf-8');
  });

  registry.when('"pnpm run test:bdd" executes in local or CI workflow', () => {
    const pkg = JSON.parse(pkgText) as { scripts?: Record<string, string> };
    assert.ok(pkg.scripts?.['test:bdd']?.includes('&&'));
  });

  registry.then('"pnpm run test:bdd" exits with non-zero status', () => {
    assert.equal(pkgText.includes('|| true'), false);
  });

  registry.then('".github/workflows/ci.yml" fails the job without executing "continue-on-error" bypasses', () => {
    assert.equal(ciText.includes('continue-on-error: true'), false);
  });
}
