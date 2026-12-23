// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-096-nominal-polyglot-indirect-coverage.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a polyglot repository containing JaCoCo XML, Go coverprofile, or multiple .NET TestResults Cobertura XML coverage reports alongside analyzed source files"],
  ['given', "FunctionMetrics with exact [startLine, endLine] boundaries and normalized public or non-public visibility"],
  ['given', "quality-policy.yaml configuring thresholds.test_enforcement.indirect_coverage_scope as non-public (default) or all"],
  ['when', "Gate 1 (aisdlc verify quality) runs readCoveredLinesByFile to merge all discovered coverage reports and evaluates isFunctionCoveredByLines for functions without direct test name references"],
  ['then', "readCoveredLinesByFile parses JaCoCo XML (ci > 0), expands Go coverprofile line intervals (count > 0), and recursively merges all multi-project Cobertura XML reports into a unified per-file covered-line map while respecting excluded directories"],
  ['given', "under indirect_coverage_scope non-public, non-public functions with at least one covered line inside [startLine, endLine] satisfy Gate 1 while public functions with direct unit-test references pass"],
  ['given', "under indirect_coverage_scope all, both public and non-public functions with covered lines inside [startLine, endLine] satisfy Gate 1 and transition to COVERAGE-EVAL-PASSED"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
