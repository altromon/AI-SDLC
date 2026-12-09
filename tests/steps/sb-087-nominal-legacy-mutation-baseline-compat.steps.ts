// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-087-nominal-legacy-mutation-baseline-compat.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a Stryker-only workspace whose quality-baseline.json holds only the CHG-086 top-level mutation block without mutation.engines entries"],
  ['given', "a valid Stryker mutation report whose score meets the legacy baseline"],
  ['when', "aisdlc verify mutation evaluates gate AISDLC007 without --engine"],
  ['then', "the stryker-js engine is ratcheted against the legacy top-level mutation baseline"],
  ['given', "the verdict, exit code, and existing CHG-086 output fields are identical to CHG-086 behaviour"],
  ['given', "a score below the legacy baseline still blocks gate AISDLC007"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
