// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-084-01-sb-lc-gherkin-compiler.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "a workspace with valid \"SB-*\" artifacts and an active \"LC-*\" lifecycle defining states and transitions"],
  ['when', "\"aisdlc gherkin extract\" runs twice consecutively"],
  ['then', "every compiled \".feature\" file starts with \"# language: en\" or \"# language: es\""],
  ['given', "each active \"LC-*\" produces a \"@LC-* @invalid @sneak-path\" Scenario Outline with the exact sorted complement \"(non-terminal states x triggers) \\ transitions\""],
  ['given', "both runs produce byte-identical LF-normalized \".feature\" outputs"],
  ['given', "a model configuration with \"<model_case>\""],
  ['when', "\"aisdlc gherkin extract\" and polyglot scaffolding run for \"<language>\""],
  ['then', "the compiler produces \"<expected_output>\""],
  ['given', "a compiled \".feature\" file whose sneak-path Examples table has been edited manually"],
  ['when', "\"aisdlc verify gherkin\" compares disk output against compiled SB/LC bytes"],
  ['then', "synchronization fails and reports the out-of-sync feature file"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
