// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-087-fail-1-per-engine-regression.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a multi-stack workspace with per-engine baselines and ratchet enforcement enabled"],
  ['given', "valid reports in which one engine scores below its own baseline or below min_mutation_score while the other engines score above theirs"],
  ['when', "aisdlc verify mutation evaluates gate AISDLC007 for all detected engines"],
  ['then', "gate AISDLC007 transitions to GATE-BLOCKED with a non-zero exit code"],
  ['given', "the diagnostic names the regressing engine with its current score, threshold, and delta"],
  ['given', "higher scores of the other engines do not compensate for the regressing engine"],
  ['given', "no baseline is updated even when --update-baseline is requested"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
