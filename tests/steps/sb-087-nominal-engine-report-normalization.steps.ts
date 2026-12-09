// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-087-nominal-engine-report-normalization.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a realistic native report fixture for each engine stryker-js, stryker-net, pitest, mutmut, cargo-mutants, and gremlins with known killed, survived, timeout, no coverage, compile error, and ignored mutant counts"],
  ['given', "no mutation tool installed on the host"],
  ['when', /^aisdlc verify mutation --engine ([^"]+) --report ([^"]+) evaluates gate AISDLC007 for each engine$/],
  ['then', "each fixture normalizes into a mutation report summary whose counts and score equal the expected values for that engine"],
  ['given', "normalizing the same fixture twice yields byte-identical summaries"],
  ['given', "the gate output identifies the evaluated engine id alongside its summary"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
