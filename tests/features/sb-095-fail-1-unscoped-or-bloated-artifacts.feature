# language: en
# Source: specs/product/sb-095-fail-1-unscoped-or-bloated-artifacts.md
@SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS @automated @regression @UC-095-OUTPUT-TOKEN-OPTIMIZATION @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Block Targeted Quality Verification on Out-of-Workspace or Invalid Paths and Reject Rule or Artifact Violations
  Scenario: Block Targeted Quality Verification on Out-of-Workspace or Invalid Paths and Reject Rule or Artifact Violations
    Given an aisdlc verify quality --files invocation referencing a path outside the workspace root, a non-existent file, or a source file violating AST quality thresholds
    When aisdlc verify quality --files validates target confinement and evaluates quality metrics
    Then the command transitions to OPTIMIZATION-VIOLATED and exits with a non-zero exit code
    And a deterministic diagnostic identifies the path confinement failure, missing target, or exact function quality violation without scanning unrelated workspace files or modifying disk state
