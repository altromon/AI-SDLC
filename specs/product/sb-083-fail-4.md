---
id: SB-083-FAIL-4
type: structured-behaviour
title: Reject Ratchet Expansion or Re-Introduction of Pruned Legacy ID
status: active
illustrates:
  - UC-083-PDAC-V03-CORE
given:
  - a pdac-v5-ratchet.json file containing an ID absent from the compiled ReadonlySet or Git base
when: evaluatePdacV5Ratchet evaluates the ratchet
then:
  - a ratchet violation is emitted and verify:all exits with 1
---

## Intent

[COVERS: FAIL-4]
Verifies monotonic shrink-only v5 ratchet enforcement.

## Boundaries

Covers `[FAIL-4 -> BR-083-02-MONOTONIC-RATCHET-INVARIANT]` on `UC-083-PDAC-V03-CORE`.
