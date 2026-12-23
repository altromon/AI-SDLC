# language: en
# Source: specs/product/sb-096-nominal-polyglot-indirect-coverage.md
@SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE @automated @regression @UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Accept Visibility-Permitted Indirect Coverage Across Merged Polyglot Reports Using Exact Function Line Ranges
  Scenario: Accept Visibility-Permitted Indirect Coverage Across Merged Polyglot Reports Using Exact Function Line Ranges
    Given a polyglot repository containing JaCoCo XML, Go coverprofile, or multiple .NET TestResults Cobertura XML coverage reports alongside analyzed source files
    And FunctionMetrics with exact [startLine, endLine] boundaries and normalized public or non-public visibility
    And quality-policy.yaml configuring thresholds.test_enforcement.indirect_coverage_scope as non-public (default) or all
    When Gate 1 (aisdlc verify quality) runs readCoveredLinesByFile to merge all discovered coverage reports and evaluates isFunctionCoveredByLines for functions without direct test name references
    Then readCoveredLinesByFile parses JaCoCo XML (ci > 0), expands Go coverprofile line intervals (count > 0), and recursively merges all multi-project Cobertura XML reports into a unified per-file covered-line map while respecting excluded directories
    And under indirect_coverage_scope non-public, non-public functions with at least one covered line inside [startLine, endLine] satisfy Gate 1 while public functions with direct unit-test references pass
    And under indirect_coverage_scope all, both public and non-public functions with covered lines inside [startLine, endLine] satisfy Gate 1 and transition to COVERAGE-EVAL-PASSED
