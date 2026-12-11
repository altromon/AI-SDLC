# language: en
# Source: specs/product/sb-089-fail-1-pr-lifecycle-sync-guard.md
@SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD @automated @regression @UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
Feature: Block aisdlc pr sync on Workspace Path Traversal, Missing SDD State, or Malformed Lifecycle Markers
  Scenario: Block aisdlc pr sync on Workspace Path Traversal, Missing SDD State, or Malformed Lifecycle Markers
    Given an aisdlc pr sync invocation targeting a file outside the workspace root, referencing a missing SDD change, or operating on a PR body with unpaired, inverted, or duplicated AI-SDLC-LIFECYCLE markers
    When aisdlc pr sync validates the inputs and target marker boundaries
    Then the command transitions to PR-LIFECYCLE-BLOCKED and exits with a non-zero exit code
    And a deterministic diagnostic explains the exact guardrail violation (path traversal, missing SDD state, or malformed markers)
    And no target file is modified or truncated on disk
