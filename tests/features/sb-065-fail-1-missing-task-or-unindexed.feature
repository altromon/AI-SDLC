# language: en
# Source: specs/product/sb-065-fail-1-missing-task-or-unindexed.md
@SB-065-FAIL-1-MISSING-TASK-OR-UNINDEXED @automated @regression @UC-065-CODE-GRAPH-CONTEXT @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Report unresolved references or fail on unknown task or out-of-root target
  Scenario: Report unresolved references or fail on unknown task or out-of-root target
    Given an unknown TSK-* identifier or a target path outside repoRoot
    When get_task_context or query_code_graph is invoked
    Then the engine rejects out-of-root paths or reports the missing TSK-* / unresolved cited artifacts explicitly
    And no unrelated specifications or out-of-root file contents are exposed
