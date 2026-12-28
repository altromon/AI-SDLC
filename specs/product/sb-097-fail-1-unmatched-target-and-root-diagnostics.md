---
id: SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS
type: structured-behaviour
title: Emit Root-Diagnostic ERR_TARGET_NOT_FOUND When Target Is Unmatched Across All Fallback Tiers
status: draft
illustrates:
  - UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-097-CODE-GRAPH-QUERY-LIFECYCLE
  transition: TR-097-NOT-FOUND
given:
  - an MCP server whose effective resolved root contains either zero indexed source files (e.g. a cwd mismatch with no .aisdlc directory) or source files that do not match the requested target
when: query_code_graph is invoked with a target that fails exact path/symbol, exact basename, case-insensitive exact, and bounded case-insensitive substring matching
then:
  - resolveStartNodes returns zero matched start nodes and transitions to CGQ-TARGET-NOT-FOUND
  - the error response emits ERR_TARGET_NOT_FOUND including the effective resolved root path and an actionable diagnostic hint whenever zero source files or no .aisdlc directory are present in that root
uses-terms:
  - TERM-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
---


## Intent

[COVERS: FAIL-1]
Verifies fail-closed error diagnostics when no target matches across all tiered fallback strategies, surfacing the effective resolved workspace root and missing-source / missing-`.aisdlc` hints so agents can immediately detect and correct cwd mismatches.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`, `TR-097-NOT-FOUND` (`CGQ-RESOLVING -> CGQ-TARGET-NOT-FOUND`), and `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001`.
