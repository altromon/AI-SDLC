---
id: SB-084-FAIL-4-ROOT-BDD-MISSING-EVIDENCE
type: structured-behaviour
title: Block Missing Verification Evidence or Disconnected Root BDD Suite in CI
status: draft
illustrates:
  - UC-084-GHERKIN-SB-LC-COMPILER
covers-transition:
  lifecycle: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
  transition: TR-MISSING-EVIDENCE
given:
  - a repository where reports/verification-evidence.json is absent or root tests/steps are omitted from test:bdd
when: aisdlc verify testing or the CI BDD step executes
then:
  - evidence transitions to STALE-OR-INVALID with AISDLC006 missing-evidence diagnostic
  - the CI verification gate exits with status 1
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
---

## Intent

[COVERS: FAIL-4]
Verifies that missing `reports/verification-evidence.json` or disconnected root BDD execution fails CI deterministically.

## Boundaries

Covers `[FAIL-4 -> PRE-4]` on `UC-084-GHERKIN-SB-LC-COMPILER` and `TR-MISSING-EVIDENCE` (`PENDING -> STALE-OR-INVALID`) on `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`.
