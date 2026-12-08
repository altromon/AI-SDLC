---
id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
type: business-rule
title: Deterministic PDaC v0.3 Validation, Lifecycle Liveness, and Zero-Heuristic Contract
status: draft
version: 0.1.0
schema-version: '1.0'
enforcement-level: strict-invariant
defined-in: BC-AI-SDLC-GOVERNANCE
supersedes: null
superseded-by: null
---

# BR-083-01-DETERMINISTIC-PDAC-CONTRACT: Deterministic PDaC v0.3 Validation, Lifecycle Liveness, and Zero-Heuristic Contract

## 1. Rule Statement
All Product Definition as Code (PDaC v0.3 / `v1alpha2`) structural, lifecycle, traceability, bilingualism, and verification invariants MUST be enforced deterministically without keyword-guessing heuristics or silent digest mutation:
1. Closed JSON Schemas (`additionalProperties: false`) in `schemas/product/` MUST remain structurally identical to upstream `prodshape v1alpha2`, while `SEC-REQ-*` (`security/`) and `PRIV-REQ-*` (`privacy/` / `specs/privacy/`) MUST satisfy the `QR-*` verification contract (`quality-attribute`, `applies-to`, `verification`) isolated outside `product/`.
2. Artifact and `.feature` digests MUST be computed over raw file bytes with CRLF and lone CR normalized to LF (`/\r\n?/g` -> `\n`, RFC 0038), and `aisdlc check --fix` MUST NEVER auto-refresh stale citation digests (`PRODUCT061`), which MAY only be updated via explicit `aisdlc pdac recite`.
3. After stripping fenced code blocks (```` ``` ```` / `~~~`) and HTML comments (`<!-- ... -->`), every Markdown specification MUST use homogeneous `en` OR `es` required `##` body headings (`AISDLC001`), every Domain Lifecycle (`LC-*`) MUST satisfy the 4-role state topology (`1` initial, `>= 1` intermediate, `>= 1` `[<STATE-ID> -> NOMINAL]` terminal, `>= 1` `[<STATE-ID> -> FAIL]` terminal under `State Semantics` / `Semántica de Estados` with strict 1-to-1 single-polarity mapping on `terminal: true` states only, `AISDLC002`) with zero non-terminal deadlocks (`AISDLC003`), every Use Case (`UC-*`) MUST maintain 1:1 `[PRE-k]` and `[FAIL-j -> PRE-k | BR-*]` traceability verified against deterministic `[COVERS: NOMINAL]` and `[COVERS: FAIL-j]` markers under `## Intent` / `## Intención` in `SB-*` (`AISDLC004`), and requirements (`FR-*`, `QR-*`, `SEC-REQ-*`, `PRIV-REQ-*`) MUST verify via `verification[].scenario-ref` (`SB-*`) without `*_KEYWORDS` regex heuristics or untagged structural fallbacks (`AISDLC008`).

## 2. Rationale
Keyword heuristics (`NOMINAL_KEYWORDS`, `BOUNDARY_KEYWORDS`, `INVALID_KEYWORDS`), semantic content stripping in SHA-256 digests, and silent `check --fix` digest rewrites allow specification drift and untestable prose to pass CI unnoticed. Locking byte-accurate RFC 0038 digests, RFC 6901 JSON Pointers, closed `en`/`es` section contracts, and explicit state-machine/failure-condition semantics guarantees identical diagnostics across all operating systems and tools.

## 3. Step 5 Native PDaC v0.3 Migration Contract
During Step 5 implementation of `CHG-083`, this artifact MUST be migrated to `product/business-rules/br-083-01-deterministic-pdac-contract.md` conforming to closed `schemas/product/business-rule.schema.json` (`v1alpha2`) with `applies-to: [BC-AI-SDLC-GOVERNANCE]` and canonical `Rule`, `Rationale`, `Examples`, and `Exceptions` sections.
