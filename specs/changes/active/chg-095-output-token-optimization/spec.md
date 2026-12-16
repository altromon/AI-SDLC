---
id: SPEC-CHG-095-OUTPUT-TOKEN-OPTIMIZATION
type: delivery-spec
change-id: CHG-095-OUTPUT-TOKEN-OPTIMIZATION
profile: minor
handoff: HOF-CHG-095-OUTPUT-TOKEN-OPTIMIZATION
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-095-OUTPUT-TOKEN-OPTIMIZATION"
  - "@automated"
citations:
  - id: UC-095-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:0d8a51ac746440bd6ac4b29fdea2ad79e18eca0d827fcd00dd58efeefd1aaea3
    comment: Primary use case.
  - id: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
    digest: sha256:0d72013d6c8abc2f26c6652341aa8d05e4fa27feba0b2d2fb79a74edc20815b2
    comment: Normative requirements (cited by ID; no prose duplication).
  - id: SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:7c3027d42e8bc33088566e3fe99ad30e1aed4f94861d6619d5485d6fdc681fda
    comment: Nominal structured behaviour.
  - id: SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
    digest: sha256:def291d27443255886a3a50c7b53c3360b0434cce32c9a7c7c52356658dd37a3
    comment: Fail-closed confinement and violation behaviour.
  - id: CMP-095-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:fde37bf41a81f0ba9cb0233061fd442fe13af929e7f1cd251876243cb4076f66
    comment: Implementing component.
---

# Delivery Specification: CHG-095-OUTPUT-TOKEN-OPTIMIZATION

## 1. Catalog Scope & Traceability

| Category | Canonical ID | Action | Scope Reference |
| :--- | :--- | :--- | :--- |
| Use Case | `UC-095-OUTPUT-TOKEN-OPTIMIZATION` | `ADDED` | See canonical `specs/product/uc-095-output-token-optimization.md` |
| Requirement | `FR-095-OUTPUT-TOKEN-OPTIMIZATION-001` | `ADDED` | 4 optimization levers (rules/templates, lean SDD, `--files` quality CLI, surgical edits & compact audits) |
| Structured Behaviour | `SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION` | `ADDED` | `TR-095-VERIFY-PASS` (`tests/features/sb-095-nominal-output-token-optimization.feature`) |
| Structured Behaviour | `SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS` | `ADDED` | `TR-095-VERIFY-BLOCK` (`tests/features/sb-095-fail-1-unscoped-or-bloated-artifacts.feature`) |
| Architecture Component | `CMP-095-OUTPUT-TOKEN-OPTIMIZATION` | `ADDED` | `specs/architecture/CMP-095-OUTPUT-TOKEN-OPTIMIZATION.md` |

## 2. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-095-OUTPUT-TOKEN-OPTIMIZATION @FR-095-OUTPUT-TOKEN-OPTIMIZATION-001 @UC-095-OUTPUT-TOKEN-OPTIMIZATION @functional @automated
Feature: Output Token Optimization across Rules, SDD Templates, and CLI
  As an ACT-AI-AGENT
  I want lean SDD scaffolding, non-overlapping QA/Dev test boundaries, targeted quality checks, and compact audits
  So that output token consumption and retry loops drop without weakening governance

  @nominal
  Scenario: Targeted per-file quality verification and lean SDD scaffolding pass
    Given a workspace with valid source files and synchronized rules for TERM-095-OUTPUT-TOKEN-OPTIMIZATION
    When aisdlc verify quality --files is invoked on compliant workspace-confined files
    Then only the supplied files are analyzed and the command exits with status 0
    And aisdlc change new emits compact citation-based SDD skeletons without code blocks in design.md

  @boundary
  Scenario Outline: Targeted file list boundary handling
    Given a workspace with targeted file selection "<target>"
    When aisdlc verify quality --files is executed
    Then the command outcome matches "<expected>"

    Examples:
      | target                         | expected |
      | single-valid-file              | pass     |
      | two-valid-files-patch-boundary | pass     |
      | multi-valid-files              | pass     |

  @invalid
  Scenario Outline: Fail-closed workspace confinement, baseline guard, and threshold enforcement
    Given an invalid quality target "<target>"
    When aisdlc verify quality --files is executed
    Then the command exits with non-zero status and deterministic diagnostic "<diagnostic>"

    Examples:
      | target                         | diagnostic                           |
      | ../outside-workspace.ts        | PATH_OUTSIDE_WORKSPACE               |
      | src/does-not-exist.ts          | TARGET_FILE_NOT_FOUND                |
      | empty-file-list                | TARGET_FILES_EMPTY                   |
      | README.md                      | TARGET_FILE_UNSUPPORTED              |
      | valid.ts --update-baseline     | TARGETED_BASELINE_UPDATE_FORBIDDEN   |
      | src/high-complexity.ts         | QUALITY_THRESHOLD_FAILED             |
```

## 3. Cybersecurity & Confinement Scenarios

```gherkin
@CHG-095-OUTPUT-TOKEN-OPTIMIZATION @security @mitigation @FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
Feature: Workspace Path Confinement for Targeted Quality Verification
  Scenario: Reject path traversal or symlink escape outside workspace root
    Given a --files argument attempting directory traversal or symlink escape outside the workspace root
    When aisdlc verify quality --files validates target confinement
    Then execution halts immediately with a non-zero exit code and deterministic confinement error without scanning unrelated files
  Scenario: Forbid combining --files with --update-baseline
    Given a valid workspace-confined file passed with both --files and --update-baseline
    When aisdlc verify quality --files validates invocation invariants
    Then execution halts immediately with exit code 1 and diagnostic TARGETED_BASELINE_UPDATE_FORBIDDEN without modifying quality-baseline.json
```
