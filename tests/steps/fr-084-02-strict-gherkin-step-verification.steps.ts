// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-084-02-strict-gherkin-step-verification.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "every step in every compiled \".feature\" file matches exactly one implemented step definition"],
  ['when', "\"aisdlc verify gherkin\" executes"],
  ['then', "zero \"AISDLC005\" diagnostics are reported"],
  ['given', "the command exits with status \"0\""],
  ['given', "a \"<language>\" step suite containing a \"<defect_kind>\" step binding"],
  ['when', "\"aisdlc verify gherkin\" evaluates the workspace"],
  ['then', "diagnostic \"AISDLC005\" is emitted with classification \"<defect_kind>\""],
  ['given', "the command exits with status \"1\""],
  ['given', "a newly scaffolded step definition containing a pending or not-implemented marker"],
  ['when', "\"aisdlc verify gherkin\" runs"],
  ['then', "diagnostic \"AISDLC005\" blocks the gate with exit status \"1\""],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
