---
id: SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION
type: structured-behaviour
title: Enforce Lean SDD Scaffolding, QA/Dev Test Boundaries, Targeted Per-File Quality Checks, and Compact Audits
status: draft
illustrates:
  - UC-095-OUTPUT-TOKEN-OPTIMIZATION
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-095-OUTPUT-TOKEN-OPTIMIZATION-LIFECYCLE
  transition: TR-095-VERIFY-PASS
given:
  - synchronized cross-IDE agent rules, skills, and SDD templates implementing TERM-095-OUTPUT-TOKEN-OPTIMIZATION
  - a workspace with valid source files under the repository root and canonical upstream requirement IDs
when: an agent scaffolds a change via aisdlc change new, runs targeted verification via aisdlc verify quality --files <paths...>, and follows the synchronized rules
then:
  - aisdlc verify quality --files analyzes only the specified workspace-confined files and exits with status 0 when thresholds pass, transitioning to OPTIMIZATION-COMPLIANT
  - aisdlc change new pre-populates compact SDD skeletons with upstream ID citations, forbids full implementation code blocks in design.md, and documents patch sizing for isolated changes touching at most 2 files
  - cross-IDE testing and agent templates enforce non-overlapping QA/Dev test ownership, parameterized test matrices, deterministic CLI offloading, surgical edit_file usage, and compact tabular audit findings without duplicate directives
uses-terms:
  - TERM-095-OUTPUT-TOKEN-OPTIMIZATION
---


## Intent

[COVERS: NOMINAL]
Verifies end-to-end compliance of all four `TERM-095-OUTPUT-TOKEN-OPTIMIZATION` levers across `@aisdlc/core`, `@aisdlc/cli`, SDD templates, and synchronized cross-IDE agent rules.

## Boundaries

Covers `TR-095-VERIFY-PASS` (`OPTIMIZATION-VALIDATING -> OPTIMIZATION-COMPLIANT`) on `LC-095-OUTPUT-TOKEN-OPTIMIZATION-LIFECYCLE` and `FR-095-OUTPUT-TOKEN-OPTIMIZATION-001`.
