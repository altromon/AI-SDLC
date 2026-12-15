---
id: FR-065-TASK-CONTEXT-PACKER-001
type: functional-requirement
title: On-Demand Task Context Packer (Minimal Spec + k-Hop Code Subgraph)
status: draft
derived-from:
  - UC-065-CODE-GRAPH-CONTEXT
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-065-NOMINAL-GRAPH-AND-CONTEXT-PACK
  - scenario-ref: SB-065-FAIL-1-MISSING-TASK-OR-UNINDEXED
uses-terms:
  - TERM-065-CODE-GRAPH-CONTEXT
---

## Requirement
1. **Minimal Spec Subgraph**: Given a valid `TSK-*` identifier, `get_task_context(taskId, depth?)` MUST resolve the task specification and extract concise summaries (ID, title, status, and key acceptance summary) of its cited upstream artifacts (`FR-*`, `CMP-*`, `ADR-*`, `SEC-REQ-*`, `PRIV-REQ-*`), excluding uncited specifications.
2. **Combined k-Hop Code Subgraph**: In the same single-call payload, `get_task_context` MUST invoke the bounded k-hop code graph query for the task's impacted files, returning symbol signatures and import edges without full file bodies.
3. **Token-Minimized Deterministic Output**: The packed context MUST be deterministic and explicitly report missing or unresolved references if any cited artifact or task is absent.

## Rationale
Eliminates redundant file reads during SDD execution by delivering both spec context and code topology in one bounded call.
