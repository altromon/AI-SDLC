// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-096-fail-1-public-method-or-missing-coverage.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a repository with analyzed functions lacking direct unit-test name references"],
  ['given', "one of three violation conditions — a public/exported function covered only indirectly under indirect_coverage_scope non-public, any function covered only indirectly under indirect_coverage_scope none, or a non-public function whose only covered lines fall outside its exact [startLine, endLine] range in an adjacent function (e.g. endLine + 1 to endLine + 4)"],
  ['when', "Gate 1 (aisdlc verify quality) evaluates indirect line coverage and visibility enforcement"],
  ['then', "isFunctionCoveredByLines returns false when no covered line falls strictly within [startLine, endLine]"],
  ['given', "Gate 1 rejects the uncovered or scope-ineligible function, transitions to COVERAGE-EVAL-FAILED, and reports a deterministic diagnostic identifying the function and missing direct unit-test coverage"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
