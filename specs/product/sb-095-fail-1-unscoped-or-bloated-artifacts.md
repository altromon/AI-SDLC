---
id: SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
type: structured-behaviour
title: Block Targeted Quality Verification on Out-of-Workspace or Invalid Paths and Reject Rule or Artifact Violations
status: draft
illustrates:
  - UC-095-OUTPUT-TOKEN-OPTIMIZATION
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-095-OUTPUT-TOKEN-OPTIMIZATION-LIFECYCLE
  transition: TR-095-VERIFY-BLOCK
given:
  - an aisdlc verify quality --files invocation referencing a path outside the workspace root, a non-existent file, or a source file violating AST quality thresholds
when: aisdlc verify quality --files validates target confinement and evaluates quality metrics
then:
  - the command transitions to OPTIMIZATION-VIOLATED and exits with a non-zero exit code
  - a deterministic diagnostic identifies the path confinement failure, missing target, or exact function quality violation without scanning unrelated workspace files or modifying disk state
uses-terms:
  - TERM-095-OUTPUT-TOKEN-OPTIMIZATION
---


## Intent

[COVERS: FAIL-1]
Verifies fail-closed workspace confinement and targeted threshold enforcement for `aisdlc verify quality --files`, ensuring invalid, out-of-workspace, or non-compliant targets are rejected cleanly.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-095-OUTPUT-TOKEN-OPTIMIZATION`, `TR-095-VERIFY-BLOCK` (`OPTIMIZATION-VALIDATING -> OPTIMIZATION-VIOLATED`), and `FR-095-OUTPUT-TOKEN-OPTIMIZATION-001`.
