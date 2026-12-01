---
id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
type: business-rule
title: Monotonic Shrink-Only v5 Ratchet Invariant for Legacy Product Artifacts
status: draft
version: 0.1.0
schema-version: '1.0'
enforcement-level: strict-invariant
defined-in: BC-AI-SDLC-GOVERNANCE
supersedes: null
superseded-by: null
---

# BR-083-02-MONOTONIC-RATCHET-INVARIANT: Monotonic Shrink-Only v5 Ratchet Invariant for Legacy Product Artifacts

## 1. Rule Statement
Upon activation of the PDaC v0.3 core engine on `feat/v5-pdac-deterministic-validation` (`CHG-083` / `#256`), global verification (`aisdlc verify all`) MUST enforce immediate zero-error compliance across 100% of repository artifacts for all 42 `PRODUCT*` diagnostic codes (including `SEC-REQ-*` and `PRIV-REQ-*` with 0 PDaC errors) and `AISDLC001`–`003`. Transitional exemptions in `pdac-v5-ratchet.json` MUST obey a strict monotonic shrink-only invariant:
1. `pdac-v5-ratchet.json` MAY ONLY exempt pre-existing legacy IDs (`49` legacy `UC-*` and `82` legacy `FR-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*` artifacts present prior to `CHG-083`) and ONLY for semantic authoring rules `AISDLC004` (`[PRE-k]`/`[FAIL-j]` + `SB-*`) and `AISDLC008` (`verification[].scenario-ref` over transitional `verification[].scenario`).
2. Adding any new artifact ID to `pdac-v5-ratchet.json`, increasing its entry count, or exempting `UC-083` (or any newly created/modified `UC-*`, `LC-*`, `SB-*`, `TERM-*`, `FR-*`, `QR-*`, `SEC-REQ-*`, or `PRIV-REQ-*`) is strictly forbidden and MUST fail the gate.
3. Once a legacy artifact satisfies `AISDLC004`/`AISDLC008` (across `#254` and `#257`), its ID MUST be pruned from `pdac-v5-ratchet.json` and MUST NEVER re-enter.

## 2. Rationale
Immediate global blocking prevents regression on `feat/v5-pdac-deterministic-validation` from the first commit of Ola 0 while respecting atomic `1 UC = 1 CHG` domain modeling in `#254` (13 draft UCs) and `#257` (36 active UCs) without fabricating synthetic domain state machines during mechanical schema migration.

## 3. Step 5 Native PDaC v0.3 Migration Contract
During Step 5 implementation of `CHG-083`, this artifact MUST be migrated to `product/business-rules/br-083-02-monotonic-ratchet-invariant.md` conforming to closed `schemas/product/business-rule.schema.json` (`v1alpha2`) with `applies-to: [BC-AI-SDLC-GOVERNANCE]` and canonical `Rule`, `Rationale`, `Examples`, and `Exceptions` sections.
