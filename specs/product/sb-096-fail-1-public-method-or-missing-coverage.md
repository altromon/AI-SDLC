---
id: SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE
type: structured-behaviour
title: Reject Public Functions Without Direct Tests Under Non-Public Scope, Any Indirect Coverage Under None Scope, or Adjacent-Line Overflow
status: draft
illustrates:
  - UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-096-INDIRECT-COVERAGE-EVALUATION-LIFECYCLE
  transition: TR-096-BLOCK
given:
  - a repository with analyzed functions lacking direct unit-test name references
  - one of three violation conditions — a public/exported function covered only indirectly under indirect_coverage_scope non-public, any function covered only indirectly under indirect_coverage_scope none, or a non-public function whose only covered lines fall outside its exact [startLine, endLine] range in an adjacent function (e.g. endLine + 1 to endLine + 4)
when: Gate 1 (aisdlc verify quality) evaluates indirect line coverage and visibility enforcement
then:
  - isFunctionCoveredByLines returns false when no covered line falls strictly within [startLine, endLine]
  - Gate 1 rejects the uncovered or scope-ineligible function, transitions to COVERAGE-EVAL-FAILED, and reports a deterministic diagnostic identifying the function and missing direct unit-test coverage
uses-terms:
  - TERM-096-POLYGLOT-INDIRECT-COVERAGE
---


## Intent

[COVERS: FAIL-1]
Verifies fail-closed Gate 1 enforcement when public functions lack direct unit tests under the default `non-public` scope, when `indirect_coverage_scope` is set to `none`, or when only lines outside a function's exact `[startLine, endLine]` boundaries are covered.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE`, `TR-096-BLOCK` (`COVERAGE-EVAL-ANALYZING -> COVERAGE-EVAL-FAILED`), and `FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001`.
