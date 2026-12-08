// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-084-04-root-bdd-ci-wiring.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "root \"package.json\" configures \"test:bdd\" to run both \"tests/steps\" and \"examples/sentinel-core/tests/steps\""],
  ['given', "\".github/workflows/ci.yml\" runs \"pnpm run test:bdd\" before \"verify:all\""],
  ['when', "\"pnpm run test:bdd\" executes"],
  ['then', "both the root BDD suite and \"examples/sentinel-core\" BDD suite execute and pass"],
  ['given', "fresh \"reports/verification-evidence.json\" is emitted for subsequent \"verify:testing\" validation"],
  ['given', "a BDD test target \"<suite_scope>\""],
  ['when', "\"pnpm run test:bdd\" runs"],
  ['then', "\"<expected_execution>\" is confirmed"],
  ['given', "a failing assertion in a root \"tests/steps/\" specification"],
  ['when', "\"pnpm run test:bdd\" runs in local or CI environment"],
  ['then', "the command exits with non-zero status and blocks CI merge"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
