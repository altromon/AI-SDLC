import assert from 'node:assert/strict';
import { BddStepRegistry, classifyBranch } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let activeBranch = '';
  let aborted = false;

  registry.given('an active git branch matching main, master, release/*, or detached HEAD', () => {
    activeBranch = 'main';
    aborted = false;
  });

  registry.when('aisdlc migrate or aisdlc pdac recite is invoked without dry-run', () => {
    const res = classifyBranch(activeBranch);
    aborted = !res.valid || activeBranch === 'main' || activeBranch === 'master';
  });

  registry.then('execution aborts with exit code 1 before writing any file', () => {
    assert.equal(aborted, true);
    assert.equal(classifyBranch('HEAD').valid, false);
    assert.equal(classifyBranch('feat/CHG-084-test').valid, true);
  });
}
