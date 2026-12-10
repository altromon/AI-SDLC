---
id: SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD
type: structured-behaviour
title: Block aisdlc pr sync on Workspace Path Traversal, Missing SDD State, or Malformed Lifecycle Markers
status: draft
illustrates:
  - UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
covers-transition:
  lifecycle: LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE
  transition: TR-089-SYNC-BLOCK
given:
  - an aisdlc pr sync invocation targeting a file outside the workspace root, referencing a missing SDD change, or operating on a PR body with unpaired, inverted, or duplicated AI-SDLC-LIFECYCLE markers
when: aisdlc pr sync validates the inputs and target marker boundaries
then:
  - the command transitions to PR-LIFECYCLE-BLOCKED and exits with a non-zero exit code
  - a deterministic diagnostic explains the exact guardrail violation (path traversal, missing SDD state, or malformed markers)
  - no target file is modified or truncated on disk
uses-terms:
  - TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
---


## Intent

[COVERS: FAIL-1]
Verifies fail-closed guardrails protecting target files and marker boundaries when `aisdlc pr sync` encounters invalid paths, missing SDD state, or corrupted markers.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE`, `TR-089-SYNC-BLOCK` (`PR-LIFECYCLE-SYNCING -> PR-LIFECYCLE-BLOCKED`), and `FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001`.
