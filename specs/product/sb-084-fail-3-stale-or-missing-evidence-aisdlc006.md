---
id: SB-084-FAIL-3-STALE-OR-MISSING-EVIDENCE-AISDLC006
type: structured-behaviour
title: Block Stale Digest or Malformed Verification Evidence in Verify Testing
status: draft
illustrates:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
covers-transition:
  lifecycle: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
  transition: TR-REJECT-EVIDENCE
given:
  - an emitted reports/verification-evidence.json whose cited artifact digest is stale or whose payload violates verification-evidence.schema.json
when: aisdlc verify testing validates verification evidence
then:
  - evidence transitions to STALE-OR-INVALID with AISDLC006 or PRODUCT080-PRODUCT081 diagnostics
  - verification exits with status 1
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
---

## Intent

[COVERS: FAIL-3]
Verifies that stale citation digests (`AISDLC006`) or schema/target violations (`PRODUCT080`–`PRODUCT081`) in `reports/verification-evidence.json` block the testing gate.

## Boundaries

Covers `[FAIL-3 -> PRE-3]` on `UC-084-GHERKIN-SB-LC-COMPILER` and `TR-REJECT-EVIDENCE` (`EMITTED -> STALE-OR-INVALID`) on `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`.
