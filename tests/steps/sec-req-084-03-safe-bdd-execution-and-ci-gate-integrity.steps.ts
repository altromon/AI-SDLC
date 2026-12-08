// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/security/sec-req-084-03-safe-bdd-execution-and-ci-gate-integrity.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "a feature path or language argument containing shell metacharacters such as \"; echo pwned\" or \"$(id)\""],
  ['when', "the BDD runner or polyglot CLI validates and dispatches execution"],
  ['then', "the argument is rejected fail-closed or passed without shell interpretation"],
  ['given', "no injected shell command is executed"],
  ['given', "a failing assertion in root \"tests/steps/\" while \"examples/sentinel-core\" passes"],
  ['when', "\"pnpm run test:bdd\" executes in local or CI workflow"],
  ['then', "\"pnpm run test:bdd\" exits with non-zero status"],
  ['given', "\".github/workflows/ci.yml\" fails the job without executing \"continue-on-error\" bypasses"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
