// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/security/sec-req-087-01-safe-polyglot-runner-execution-and-confinement.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', /^a polyglot workspace invoking "aisdlc verify mutation --run" with "--engine" set to "([^"]+)"$/],
  ['when', "\"@aisdlc/core\" validates the engine ID against the closed six-engine allowlist"],
  ['then', "gate \"AISDLC007\" transitions to \"GATE-BLOCKED\" with a non-zero exit code"],
  ['given', "no subprocess or shell is spawned"],
  ['given', /^a polyglot workspace containing a planted executable shim for "([^"]+)" inside the repository root$/],
  ['when', /^"aisdlc verify mutation --run --engine ([^"]+)" or "aisdlc doctor" resolves the engine binary$/],
  ['then', "the workspace-local shim is not executed and subprocess invocation strictly enforces \"shell: false\""],
  ['given', "if no legitimate system binary exists, gate \"AISDLC007\" fails closed with \"GATE-BLOCKED\""],
  ['given', "a polyglot workspace with a confined repository root"],
  ['when', /^gate "AISDLC007" resolves engine "([^"]+)" report or stack path "([^"]+)"$/],
  ['then', "\"isSafeWithinRoot\" and \"realpathSync\" confinement rejects the path fail-closed with \"GATE-BLOCKED\""],
  ['given', "no file outside the repository root or inside \".git/\" is read or passed as runner cwd"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
