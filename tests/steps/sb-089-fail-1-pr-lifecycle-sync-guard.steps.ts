// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-089-fail-1-pr-lifecycle-sync-guard.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "an aisdlc pr sync invocation targeting a file outside the workspace root, referencing a missing SDD change, or operating on a PR body with unpaired, inverted, or duplicated AI-SDLC-LIFECYCLE markers"],
  ['when', "aisdlc pr sync validates the inputs and target marker boundaries"],
  ['then', "the command transitions to PR-LIFECYCLE-BLOCKED and exits with a non-zero exit code"],
  ['given', "a deterministic diagnostic explains the exact guardrail violation (path traversal, missing SDD state, or malformed markers)"],
  ['given', "no target file is modified or truncated on disk"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
