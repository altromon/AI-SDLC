---
id: SB-065-FAIL-1-MISSING-TASK-OR-UNINDEXED
type: structured-behaviour
title: Report unresolved references or fail on unknown task or out-of-root target
status: draft
illustrates:
  - UC-065-CODE-GRAPH-CONTEXT
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-065-CODE-GRAPH-CONTEXT-LIFECYCLE
  transition: TR-065-FAIL-UNKNOWN-TARGET
given:
  - an unknown TSK-* identifier or a target path outside repoRoot
when: get_task_context or query_code_graph is invoked
then:
  - the engine rejects out-of-root paths or reports the missing TSK-* / unresolved cited artifacts explicitly
  - no unrelated specifications or out-of-root file contents are exposed
uses-terms:
  - TERM-065-CODE-GRAPH-CONTEXT
---

## Intent

[COVERS: FAIL-1]
Verifies fail-closed path confinement (`repoRoot`) and explicit reporting of missing tasks or unresolved cited artifacts.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-065-CODE-GRAPH-CONTEXT` and `TR-065-FAIL-UNKNOWN-TARGET`.
