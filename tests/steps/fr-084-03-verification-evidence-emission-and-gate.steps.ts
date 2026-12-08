// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-084-03-verification-evidence-emission-and-gate.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "BDD scenarios execute via \"bdd-runner.ts\" against current product specifications"],
  ['when', "\"reports/verification-evidence.json\" is written and \"aisdlc verify testing\" runs"],
  ['then', "the evidence file conforms to \"pdac-verification-evidence/v1alpha1\""],
  ['given', "all citation digests match current raw-LF SHA-256 artifact digests with zero \"AISDLC006\" or \"PRODUCT080\"-\"PRODUCT081\" errors"],
  ['given', "\"reports/verification-evidence.json\" has condition \"<evidence_condition>\""],
  ['when', "\"aisdlc verify testing\" evaluates verification evidence"],
  ['then', "blocking diagnostic \"<expected_code>\" is emitted with exit status \"1\""],
  ['given', "a cited \"SB-*\" or \"FR-*\" markdown file was edited after the last BDD run"],
  ['when', "\"aisdlc verify testing\" runs without re-executing BDD tests"],
  ['then', "diagnostic \"AISDLC006\" reports a stale digest and exits with status \"1\""],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
