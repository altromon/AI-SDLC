// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/spec-chg-096-polyglot-indirect-coverage.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a polyglot repository with JaCoCo XML, Go coverprofile, and multiple TestResults Cobertura XML reports"],
  ['given', "quality-policy.yaml uses the default indirect_coverage_scope of non-public"],
  ['when', "Gate 1 runs readCoveredLinesByFile and auditUnitTestsPerFunction"],
  ['then', "covered lines from all reports are merged deterministically while ignoring excluded directories"],
  ['given', "non-public functions with covered lines strictly within [startLine, endLine] pass Gate 1"],
  ['given', /^a function with visibility "([^"]+)" and covered line "([^"]+)" relative to \[startLine, endLine\]$/],
  ['given', /^indirect_coverage_scope is configured as "([^"]+)"$/],
  ['when', "Gate 1 evaluates indirect line coverage without a direct unit-test reference"],
  ['then', /^the function evaluation result is "([^"]+)"$/],
  ['given', /^an invalid configuration or uncovered range "([^"]+)"$/],
  ['when', "Gate 1 parses quality-policy.yaml or evaluates indirect coverage"],
  ['then', /^Gate 1 fails closed with "([^"]+)"$/],
  ['given', "a workspace containing excluded directories and a TestResults symlink pointing outside the workspace root"],
  ['when', "findDotNetTestResultsCobertura discovers coverage.cobertura.xml files"],
  ['then', "excluded directories and out-of-workspace symlinks are ignored without reading external files"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
