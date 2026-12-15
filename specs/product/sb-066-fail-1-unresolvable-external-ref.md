---
id: SB-066-FAIL-1-UNRESOLVABLE-EXTERNAL-REF
type: structured-behaviour
title: Do not fabricate inter-file edges for external or unresolvable references
status: draft
illustrates:
  - UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-066-MULTILANG-GRAPH-RESOLUTION-LIFECYCLE
  transition: TR-066-OMIT-EXTERNAL-REF
given:
  - a source file importing an external third-party package or missing intra-repo module
when: resolveImportToNodePath evaluates the directive
then:
  - resolveImportToNodePath returns null and no false inter-file edge is added to unrelated repository files
uses-terms:
  - TERM-066-MULTILANG-GRAPH-RESOLUTION
---

## Intent

[COVERS: FAIL-1]
Verifies that unresolvable or external imports never produce fabricated edges to unrelated files in the repository.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-066-MULTILANG-CODE-GRAPH-RESOLUTION` and `TR-066-OMIT-EXTERNAL-REF`.
