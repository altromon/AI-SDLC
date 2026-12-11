// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-091-fail-1-manuals-coverage-guard.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "an operational manuals directory missing manuals/man-user-aisdlc.md or manuals/man-prod-aisdlc.md, omitting an active JRN-*, UC-*, CMP-*, or PRODUCT/AISDLC diagnostic code, or a manifest bumped beyond 6.0.0"],
  ['when', "manual coverage verification and release-version checks execute against the repository"],
  ['then', "verifyManuals reports missing or uncovered JRN-*, UC-*, or CMP-* identifiers and fails 100% Operational Manuals coverage"],
  ['given', "the dashboard Operational Manuals tab reflects the coverage gap rather than reporting 100%"],
  ['given', "version consistency verification flags any manifest drift away from 6.0.0"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
