---
id: SPEC-CHG-096-POLYGLOT-INDIRECT-COVERAGE
type: delivery-spec
change-id: CHG-096-POLYGLOT-INDIRECT-COVERAGE
profile: minor
handoff: HOF-CHG-096-POLYGLOT-INDIRECT-COVERAGE
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-096-POLYGLOT-INDIRECT-COVERAGE"
  - "@automated"
citations:
  - id: UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
    digest: sha256:458317eb16840d3ab5efe39bce7e6af15800988068a4b1033a75eeced13c1a7d
    comment: Primary use case.
  - id: FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
    digest: sha256:d3df8346a2e4cb1d440b52e73c1cf858b074c97c71d8766bbf0c02c02530beb1
    comment: Normative functional requirements (cited by ID).
  - id: SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE
    digest: sha256:b15d4a39fab93f4178437f6fb61ea6285cc7b6f1ece6ccc180e608a6e3aab893
    comment: Nominal structured behaviour.
  - id: SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE
    digest: sha256:292bfc270f623ce4be4f9a04b330d47a1d926c8308d8b343d5ccf8e2bda95045
    comment: Fail-closed public-method, none-scope, and exact-boundary rejection behaviour.
  - id: CMP-096-POLYGLOT-INDIRECT-COVERAGE
    digest: sha256:1ff32fde687fb6556eb54a581a62249c54f980337b139cf0e5e0e7aed3524e6f
    comment: Implementing architecture component.
---

# Delivery Specification: CHG-096-POLYGLOT-INDIRECT-COVERAGE

## 1. Catalog Scope & Traceability

| Category | Canonical ID | Action | Scope Reference |
| :--- | :--- | :--- | :--- |
| Use Case | `UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE` | `ADDED` | `specs/product/uc-096-polyglot-indirect-coverage-gate.md` |
| Domain Term | `TERM-096-POLYGLOT-INDIRECT-COVERAGE` | `ADDED` | `specs/product/term-096-polyglot-indirect-coverage.md` |
| Lifecycle | `LC-096-INDIRECT-COVERAGE-EVALUATION-LIFECYCLE` | `ADDED` | `specs/product/lc-096-indirect-coverage-evaluation-lifecycle.md` |
| Requirement | `FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001` | `ADDED` | JaCoCo/Go/multi-.NET Cobertura line merging, exact `[startLine, endLine]`, visibility extraction, `indirect_coverage_scope` |
| Structured Behaviour | `SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE` | `ADDED` | `TR-096-PASS` (`tests/features/sb-096-nominal-polyglot-indirect-coverage.feature`) |
| Structured Behaviour | `SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE` | `ADDED` | `TR-096-BLOCK` (`tests/features/sb-096-fail-1-public-method-or-missing-coverage.feature`) |
| Architecture Component | `CMP-096-POLYGLOT-INDIRECT-COVERAGE` | `ADDED` | `specs/architecture/CMP-096-POLYGLOT-INDIRECT-COVERAGE.md` |

## 2. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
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
```

## 3. Security & Confinement Scenarios

```gherkin
@CHG-096-POLYGLOT-INDIRECT-COVERAGE @security @mitigation @FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
Feature: Safe Workspace-Confined Recursive Coverage Discovery
  Scenario: Recursive TestResults Cobertura discovery rejects symlinks escaping workspace root and skips excluded directories
    Given a workspace containing excluded directories and a TestResults symlink pointing outside the workspace root
    When findDotNetTestResultsCobertura discovers coverage.cobertura.xml files
    Then excluded directories and out-of-workspace symlinks are ignored without reading external files
```
