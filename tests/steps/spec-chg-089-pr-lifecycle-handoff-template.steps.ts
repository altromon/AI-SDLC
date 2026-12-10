// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/spec-chg-089-pr-lifecycle-handoff-template.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "an active SDD change on disk with valid handoff.yaml, tasks.md, working branch, and current workflow phase"],
  ['given', "a PR body containing human-edited governance sections and valid AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END markers"],
  ['when', "\"aisdlc pr sync\" updates the PR body from on-disk SDD state"],
  ['then', "the command exits with status 0 and transitions to \"PR-LIFECYCLE-SYNCED\""],
  ['given', "the marker-bounded block reflects the phase progression table, CHG-*, HOF-*, UC-*, friction profile, working branch, active TSK-*, checkpoint statuses, next recommended specialist role, and Cross-IDE resumption commands"],
  ['given', "all human-edited content and mandatory PR governance sections outside the markers remain byte-for-byte preserved"],
  ['given', "re-running \"aisdlc pr sync\" with unchanged SDD state produces byte-identical output"],
  ['given', "an active SDD change whose metadata contains raw HTML comment delimiters \"<!--\" or \"-->\""],
  ['given', "a PR body file inside the workspace root with no AI-SDLC-LIFECYCLE markers yet"],
  ['when', "\"aisdlc pr sync\" updates the PR body file"],
  ['then', "the lifecycle block is inserted with a single well-ordered AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END pair"],
  ['given', "dynamic metadata fields inside the block contain no unescaped HTML comment delimiters"],
  ['given', "all pre-existing PR body sections remain intact"],
  ['given', /^an "aisdlc pr sync" invocation triggering "([^"]+)"$/],
  ['when', "\"aisdlc pr sync\" validates the inputs, SDD state, and target marker boundaries"],
  ['then', "the command transitions to \"PR-LIFECYCLE-BLOCKED\" and exits with a non-zero exit code"],
  ['given', /^a deterministic diagnostic explains "([^"]+)"$/],
  ['given', "no target file is modified or truncated on disk"],
  ['given', "a workspace with a confined repository root"],
  ['when', /^"aisdlc pr sync" is invoked with "--update-file" targeting "([^"]+)"$/],
  ['then', "path confinement rejects the target with \"PR-LIFECYCLE-BLOCKED\" and a non-zero exit code"],
  ['given', "no file outside the workspace root or inside \".git/\" is read or modified"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
