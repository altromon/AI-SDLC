// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-089-nominal-pr-lifecycle-sync.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "an active SDD change on disk with valid handoff.yaml, tasks.md, working branch, and current workflow phase"],
  ['given', "a PR body containing human-edited governance sections and valid AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END markers"],
  ['when', "aisdlc pr sync updates the PR body from on-disk SDD state"],
  ['then', "the command exits with status 0 and transitions to PR-LIFECYCLE-SYNCED"],
  ['given', "the marker-bounded block reflects the current phase progression table, CHG-*, HOF-*, UC-*, friction profile, working branch, active TSK-*, checkpoint statuses, next recommended specialist role, and Cross-IDE / Cloud Agent Resumption Block commands"],
  ['given', "all human-edited content and existing mandatory PR governance sections outside the markers remain byte-for-byte preserved"],
  ['given', "re-running aisdlc pr sync with unchanged SDD state produces byte-identical output"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
