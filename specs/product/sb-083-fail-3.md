---
id: SB-083-FAIL-3
type: structured-behaviour
title: Reject Mixed Bilingual Headings, Lifecycle Deadlocks, or Missing Scenario-Ref
status: active
illustrates:
  - UC-083-PDAC-V03-CORE
covers-transition:
  lifecycle: LC-083-PDAC-LIFECYCLE
  transition: TR-REJECT
given:
  - an unratcheted artifact with mixed EN/ES headings, deadlocked LC state, or missing scenario-ref
when: validateAisdlcPolicies evaluates the workspace
then:
  - AISDLC001-004 or AISDLC008 diagnostics are emitted with exit code 1
---

## Intent

[COVERS: FAIL-3]
Verifies AI-SDLC v5 policy enforcement across bilingualism, lifecycle topology, and QR parity.

## Boundaries

Covers `[FAIL-3 -> BR-083-01-DETERMINISTIC-PDAC-CONTRACT]` on `UC-083-PDAC-V03-CORE`.
