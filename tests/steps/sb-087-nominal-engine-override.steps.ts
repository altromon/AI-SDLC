// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-087-nominal-engine-override.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a workspace in which several stacks are auto-detected"],
  ['given', "a valid report for the pitest engine"],
  ['when', "aisdlc verify mutation --engine pitest is executed"],
  ['then', "only the pitest engine is resolved and evaluated, bypassing stack auto-detection"],
  ['given', "engines that were not selected are neither executed nor ratcheted and their baselines remain unchanged"],
  ['given', "an --engine value outside the supported engine ids is rejected with a non-zero exit code listing the supported ids"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
