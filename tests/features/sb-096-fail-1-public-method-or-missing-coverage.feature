# language: en
# Source: specs/product/sb-096-fail-1-public-method-or-missing-coverage.md
@SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE @automated @regression @UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Reject Public Functions Without Direct Tests Under Non-Public Scope, Any Indirect Coverage Under None Scope, or Adjacent-Line Overflow
  Scenario: Reject Public Functions Without Direct Tests Under Non-Public Scope, Any Indirect Coverage Under None Scope, or Adjacent-Line Overflow
    Given a repository with analyzed functions lacking direct unit-test name references
    And one of three violation conditions — a public/exported function covered only indirectly under indirect_coverage_scope non-public, any function covered only indirectly under indirect_coverage_scope none, or a non-public function whose only covered lines fall outside its exact [startLine, endLine] range in an adjacent function (e.g. endLine + 1 to endLine + 4)
    When Gate 1 (aisdlc verify quality) evaluates indirect line coverage and visibility enforcement
    Then isFunctionCoveredByLines returns false when no covered line falls strictly within [startLine, endLine]
    And Gate 1 rejects the uncovered or scope-ineligible function, transitions to COVERAGE-EVAL-FAILED, and reports a deterministic diagnostic identifying the function and missing direct unit-test coverage
