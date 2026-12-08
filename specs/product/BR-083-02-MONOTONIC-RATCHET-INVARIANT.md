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
Upon activation of the PDaC v0.3 core engine on `feat/v5-pdac-deterministic-validation` (`CHG-083` / `#256`), global verification (`aisdlc verify all` on the root repository and `pnpm run verify:example` on `examples/sentinel-core/`) MUST enforce immediate zero-error compliance across 100% of governed artifacts for all 50 non-OpenSpec `PRODUCT*` validators (`PRODUCT001`–`113` excluding OpenSpec-only `PRODUCT068`–`069`, including all `25` root `SEC-REQ-*` [`22` legacy + `3` `SEC-REQ-083-*`], `3` root `PRIV-REQ-*` [`2` legacy + `1` `PRIV-REQ-083-01`], and `1` example `SEC-REQ-*` with 0 PDaC errors) and `AISDLC001`–`003`. Transitional exemptions in `pdac-v5-ratchet.json` MUST obey a strict monotonic shrink-only invariant:
1. Root `pdac-v5-ratchet.json` MAY ONLY exempt the root repository's pre-existing legacy IDs (`48` legacy `UC-*` [`35` `active` + `13` `draft`] and `79` legacy requirements [`55` `FR-*` + `0` `QR-*` + `22` `SEC-REQ-*` + `2` `PRIV-REQ-*`] out of the `138` pre-`CHG-083` root artifacts, excluding `examples/`), while `examples/sentinel-core/pdac-v5-ratchet.json` MAY ONLY exempt its workspace-local pre-existing legacy IDs (`1` `UC-*` [`UC-STREAM-TELEMETRY`] and `3` legacy requirements [`1` `FR-*` + `1` `QR-*` + `1` `SEC-REQ-*`] out of its `8` governed artifacts), and ONLY for semantic authoring rules `AISDLC004` (`[PRE-k]`/`[FAIL-j]` + `SB-*` `[COVERS: ...]`) and `AISDLC008` (`verification[].scenario-ref` over transitional `verification[].scenario`).
2. Adding any new artifact ID to `pdac-v5-ratchet.json`, increasing its entry count above the frozen ceiling, or exempting `UC-083` (or any newly created/modified `*-083-*` or future `UC-*`, `LC-*`, `SB-*`, `TERM-*`, `FR-*`, `QR-*`, `SEC-REQ-*`, or `PRIV-REQ-*`) is strictly forbidden and MUST fail the gate.
3. Once a legacy artifact satisfies `AISDLC004`/`AISDLC008` (across `#254` for the `13` draft `UC-*` and `#257` for the `35` root active `UC-*` + `1` example `UC-*`), its ID MUST be pruned from `pdac-v5-ratchet.json` and MUST NEVER re-enter.

## 2. Rationale
Immediate global blocking prevents regression on `feat/v5-pdac-deterministic-validation` from the first commit of Ola 0 while respecting atomic `1 UC = 1 CHG` domain modeling in `#254` (13 draft UCs) and `#257` (36 active UCs) without fabricating synthetic domain state machines during mechanical schema migration.

## 3. Step 5 Native PDaC v0.3 Migration Contract
During Step 5 implementation of `CHG-083`, this artifact MUST be migrated to `product/business-rules/br-083-02-monotonic-ratchet-invariant.md` conforming to closed `schemas/product/business-rule.schema.json` (`v1alpha2`) with `applies-to: [BC-AI-SDLC-GOVERNANCE]` and canonical `Rule`, `Rationale`, `Examples`, and `Exceptions` sections.
