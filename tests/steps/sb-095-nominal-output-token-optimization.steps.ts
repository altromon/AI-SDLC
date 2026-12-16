// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-095-nominal-output-token-optimization.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "synchronized cross-IDE agent rules, skills, and SDD templates implementing TERM-095-OUTPUT-TOKEN-OPTIMIZATION"],
  ['given', "a workspace with valid source files under the repository root and canonical upstream requirement IDs"],
  ['when', "an agent scaffolds a change via aisdlc change new, runs targeted verification via aisdlc verify quality --files <paths...>, and follows the synchronized rules"],
  ['then', "aisdlc verify quality --files analyzes only the specified workspace-confined files and exits with status 0 when thresholds pass, transitioning to OPTIMIZATION-COMPLIANT"],
  ['given', "aisdlc change new pre-populates compact SDD skeletons with upstream ID citations, forbids full implementation code blocks in design.md, and documents patch sizing for isolated changes touching at most 2 files"],
  ['given', "cross-IDE testing and agent templates enforce non-overlapping QA/Dev test ownership, parameterized test matrices, deterministic CLI offloading, surgical edit_file usage, and compact tabular audit findings without duplicate directives"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
