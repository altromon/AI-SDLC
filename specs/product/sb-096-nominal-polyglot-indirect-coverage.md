---
id: SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE
type: structured-behaviour
title: Accept Visibility-Permitted Indirect Coverage Across Merged Polyglot Reports Using Exact Function Line Ranges
status: draft
illustrates:
  - UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-096-INDIRECT-COVERAGE-EVALUATION-LIFECYCLE
  transition: TR-096-PASS
given:
  - a polyglot repository containing JaCoCo XML, Go coverprofile, or multiple .NET TestResults Cobertura XML coverage reports alongside analyzed source files
  - FunctionMetrics with exact [startLine, endLine] boundaries and normalized public or non-public visibility
  - quality-policy.yaml configuring thresholds.test_enforcement.indirect_coverage_scope as non-public (default) or all
when: Gate 1 (aisdlc verify quality) runs readCoveredLinesByFile to merge all discovered coverage reports and evaluates isFunctionCoveredByLines for functions without direct test name references
then:
  - readCoveredLinesByFile parses JaCoCo XML (ci > 0), expands Go coverprofile line intervals (count > 0), and recursively merges all multi-project Cobertura XML reports into a unified per-file covered-line map while respecting excluded directories
  - under indirect_coverage_scope non-public, non-public functions with at least one covered line inside [startLine, endLine] satisfy Gate 1 while public functions with direct unit-test references pass
  - under indirect_coverage_scope all, both public and non-public functions with covered lines inside [startLine, endLine] satisfy Gate 1 and transition to COVERAGE-EVAL-PASSED
uses-terms:
  - TERM-096-POLYGLOT-INDIRECT-COVERAGE
---


## Intent

[COVERS: NOMINAL]
Verifies polyglot line-coverage parsing and multi-report merging (JaCoCo XML, Go coverprofile, multi-project .NET Cobertura XML), exact `[startLine, endLine]` boundary matching, and visibility-aware indirect coverage acceptance under `non-public` and `all` scopes.

## Boundaries

Covers `TR-096-PASS` (`COVERAGE-EVAL-ANALYZING -> COVERAGE-EVAL-PASSED`) on `LC-096-INDIRECT-COVERAGE-EVALUATION-LIFECYCLE` and `FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001`.
