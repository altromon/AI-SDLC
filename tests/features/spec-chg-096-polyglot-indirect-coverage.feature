# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/changes/active/chg-096-polyglot-indirect-coverage/spec.md
# ID Requerimiento: SPEC-CHG-096-POLYGLOT-INDIRECT-COVERAGE
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@CHG-096-POLYGLOT-INDIRECT-COVERAGE @FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001 @UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE @functional @automated
Feature: Polyglot Indirect Line Coverage and Visibility-Aware Gate 1
  As an ACT-HUMAN-ENGINEER
  I want Gate 1 to merge polyglot line-level coverage reports and enforce visibility-aware indirect coverage using exact function line ranges
  So that tested non-public helpers pass without false positives while public APIs retain direct unit-test references

  @nominal
  Scenario: Merged JaCoCo, Go coverprofile, and multi-project .NET Cobertura reports satisfy non-public helpers under default scope
    Given a polyglot repository with JaCoCo XML, Go coverprofile, and multiple TestResults Cobertura XML reports
    And quality-policy.yaml uses the default indirect_coverage_scope of non-public
    When Gate 1 runs readCoveredLinesByFile and auditUnitTestsPerFunction
    Then covered lines from all reports are merged deterministically while ignoring excluded directories
    And non-public functions with covered lines strictly within [startLine, endLine] pass Gate 1

  @boundary
  Scenario Outline: Visibility scope and exact [startLine, endLine] boundary evaluation
    Given a function with visibility "<visibility>" and covered line "<coveredLine>" relative to [startLine, endLine]
    And indirect_coverage_scope is configured as "<scope>"
    When Gate 1 evaluates indirect line coverage without a direct unit-test reference
    Then the function evaluation result is "<expected>"

    Examples:
      | visibility | coveredLine   | scope      | expected |
      | non-public | startLine     | non-public | pass     |
      | non-public | endLine       | non-public | pass     |
      | public     | startLine     | all        | pass     |
      | non-public | endLine + 1   | non-public | fail     |
      | public     | startLine     | non-public | fail     |
      | non-public | startLine     | none       | fail     |

  @invalid
  Scenario Outline: Fail-closed rejection of invalid policy scope and adjacent-function line overflow
    Given an invalid configuration or uncovered range "<case>"
    When Gate 1 parses quality-policy.yaml or evaluates indirect coverage
    Then Gate 1 fails closed with "<outcome>"

    Examples:
      | case                                  | outcome                         |
      | invalid_indirect_coverage_scope_value | FAIL_CLOSED_POLICY_ERROR        |
      | adjacent_function_line_endLine_plus_2 | MISSING_UNIT_TEST_VIOLATION     |
      | public_method_without_direct_test     | MISSING_UNIT_TEST_VIOLATION     |

@CHG-096-POLYGLOT-INDIRECT-COVERAGE @security @mitigation @FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
Feature: Safe Workspace-Confined Recursive Coverage Discovery
  Scenario: Recursive TestResults Cobertura discovery rejects symlinks escaping workspace root and skips excluded directories
    Given a workspace containing excluded directories and a TestResults symlink pointing outside the workspace root
    When findDotNetTestResultsCobertura discovers coverage.cobertura.xml files
    Then excluded directories and out-of-workspace symlinks are ignored without reading external files
