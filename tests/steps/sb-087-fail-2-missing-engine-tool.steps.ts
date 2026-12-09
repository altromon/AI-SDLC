// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-087-fail-2-missing-engine-tool.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a workspace whose detected or selected engine is cargo-mutants"],
  ['given', "the cargo-mutants tool is not resolvable on the host"],
  ['when', "aisdlc verify mutation --run evaluates gate AISDLC007"],
  ['then', "gate AISDLC007 transitions from ENGINE-RESOLUTION to GATE-BLOCKED with a non-zero exit code without spawning a shell"],
  ['given', "the AISDLC007 diagnostic names the missing engine tool and an installation remediation"],
  ['given', "the engine is never silently skipped or reported as passing"],
  ['given', "aisdlc doctor reports the cargo-mutants engine as unavailable for the Rust stack with the same remediation"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
