---
id: SB-084-FAIL-1-SNEAK-PATH-AND-COMPILE-ERROR
type: structured-behaviour
title: Reject Out-of-Sync or Incomplete SB/LC Compiled Feature Files
status: draft
illustrates:
  - UC-084-GHERKIN-SB-LC-COMPILER
given:
  - a compiled .feature file missing a computed LC-* sneak-path row or manually drifted from its source SB-* artifact
when: aisdlc verify gherkin validates synchronization against the SB/LC compiler output
then:
  - verification detects the deterministic byte mismatch and exits with status 1
uses-terms:
  - TERM-084-SNEAK-PATH
---

## Intent

[COVERS: FAIL-1]
Verifies that manual edits or missing `(non-terminal states × triggers) \ transitions` sneak-path rows are rejected deterministically.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-084-GHERKIN-SB-LC-COMPILER`.
