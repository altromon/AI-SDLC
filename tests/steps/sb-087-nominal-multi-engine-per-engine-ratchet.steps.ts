// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-087-nominal-multi-engine-per-engine-ratchet.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a workspace in which several stacks are auto-detected, for example TypeScript and Python"],
  ['given', "a quality-baseline.json with mutation.engines entries for the detected engines and existing AST violations"],
  ['given', "valid reports for every detected engine whose scores meet their own baselines and min_mutation_score"],
  ['when', "aisdlc verify mutation --update-baseline is executed without --engine"],
  ['then', "every auto-detected engine is evaluated and gate AISDLC007 transitions to GATE-PASSED with exit code 0"],
  ['given', "the output and JSON payload report a separate score, baseline, and verdict per engine"],
  ['given', /^quality-baseline\.json stores each evaluated engine under mutation\.engines\.([^"]+) while AST violations and baselines of non-evaluated engines remain unchanged$/],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
