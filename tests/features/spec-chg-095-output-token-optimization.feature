# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/changes/active/chg-095-output-token-optimization/spec.md
# ID Requerimiento: SPEC-CHG-095-OUTPUT-TOKEN-OPTIMIZATION
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
