---
id: SB-084-EMIT-VERIFICATION-EVIDENCE
type: structured-behaviour
title: BDD Runner Emits Fresh PDaC Verification Evidence JSON
status: draft
illustrates:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
covers-transition:
  lifecycle: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
  transition: TR-EMIT
given:
  - compiled feature files and implemented root and example step definitions exist
when: the BDD suite executes via pnpm run test:bdd
then:
  - bdd-runner writes reports/verification-evidence.json conforming to pdac-verification-evidence/v1alpha1
  - every result entry includes raw-LF SHA-256 citations for the verified product artifacts
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
---

## Intent

[COVERS: NOMINAL]
Verifies emission of `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`) during root and example BDD suite execution.

## Boundaries

Covers `TR-EMIT` (`PENDING -> EMITTED`) on `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`.
