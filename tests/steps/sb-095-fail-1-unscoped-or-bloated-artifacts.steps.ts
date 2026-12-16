// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-095-fail-1-unscoped-or-bloated-artifacts.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "an aisdlc verify quality --files invocation referencing a path outside the workspace root, a non-existent file, or a source file violating AST quality thresholds"],
  ['when', "aisdlc verify quality --files validates target confinement and evaluates quality metrics"],
  ['then', "the command transitions to OPTIMIZATION-VIOLATED and exits with a non-zero exit code"],
  ['given', "a deterministic diagnostic identifies the path confinement failure, missing target, or exact function quality violation without scanning unrelated workspace files or modifying disk state"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
