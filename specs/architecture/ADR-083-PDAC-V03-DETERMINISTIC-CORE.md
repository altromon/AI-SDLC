---
id: ADR-083-PDAC-V03-DETERMINISTIC-CORE
type: architecture-decision-record
title: Adopt Closed PDaC v0.3 Core, RFC 0038 Raw-LF Digests, Lifecycle Polarity Tags, and Shrink-Only v5 Ratchet
status: proposed
version: 0.1.0
schema-version: '1.0'
deciders:
  - agent-system-architect
  - ACT-TECH-LEAD
decision-date: '2026-12-01'
affects-components:
  - CMP-CORE
  - CMP-CLI
  - CMP-053-MIGRATE-ENGINE
  - CMP-083-PDAC-V03-ENGINE
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:37a77221a01f6a6775f1476537e0acb2bf9ae7320d813cd86487df7b7c6d82e2
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:cf1b2fc1e75d8b65a73e01522a75b48deba18c5e7d5a650f1215a28d03838ca0
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:3217620bcd71a3e36db23649450c4bb93e30ab56b8cebaf6acc9feae6031068a
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:177a22250f85a35f5aa0e48eccd057a8a504b399c95d30fd18f3f556c74891e1
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:119420e6340c13bb07a3c54f4896ef3d0391e4d6e5b314b53f346907d7e7f799
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:c9462b90cabfc71a6acdadbd7715d523498a4442edd0622ab6268503a4c21302
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:114b78fcea57e2f19aec9c061513ddd0fd772c32eed4b74719e0ff73a39a0509
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:e51848faa0eff0138e53e09fc207c34f163b9530a38db07369d5211d8aef56bf
  - id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
    digest: sha256:e03427b177546dc97eae5777780bf82068eedb7e611b19e25ecfd238b97117a0
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:3cfb11690aef103c7e95b7689701ef6c70d1c2711f771d99718d700f212f6fad
  - id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
    digest: sha256:4361de0b61fc44e616eddbcb1c1c5d5df9c6c214aa22e8b8807961688e3c059a
---
-->

# ADR-083: Adopt Closed PDaC v0.3 Core, RFC 0038 Raw-LF Digests, Lifecycle Polarity Tags, and Shrink-Only v5 Ratchet

## 1. Context and Problem Statement
Prior to AI-SDLC v5 (`CHG-083`), specification verification suffered from four architectural sources of non-determinism and silent drift:
1. Permissive legacy JSON Schemas (`requirement.schema.json`, `term.schema.json`) diverged from upstream `juangcarmona/productshape` `v1alpha2`, lacked closed `additionalProperties: false` contracts for `SB-*` and `LC-*`, and modeled `SEC-REQ-*`/`PRIV-REQ-*` inconsistently with `QR-*`.
2. `pdac-graph.ts` stripped `Revision History` prose before hashing and accepted dual `digest`/`rawDigest` fallbacks, while `aisdlc check --fix` silently rewrote stale `sha256` pins (`ABUSE-083-02`), masking upstream specification drift.
3. Enforcing `AISDLC002` (requiring both nominal and failure terminal states in `LC-*`) risked forking `domain-lifecycle.schema.json` if custom frontmatter properties were added to `states[]`.
4. `testing-coverage.ts` relied on fragile regex prose heuristics (`NOMINAL_KEYWORDS`, `BOUNDARY_KEYWORDS`, `INVALID_KEYWORDS`), while migrating 150 existing artifacts in a single commit required avoiding synthetic domain state machines before `#254` and `#257`.

## 2. Evaluated Architectural Options
- **Option 1: Fork upstream `prodshape` schemas and keep auto-recite in `check --fix`**: Rejected. Forking `domain-lifecycle.schema.json` breaks upstream `prodshape validate` compatibility (`PRODUCT002` on custom keys), and keeping auto-recite in `check --fix` perpetuates silent drift masking.
- **Option 2: Report-only PDaC v0.3 warning mode until `#254` and `#257` complete**: Rejected. Leaves `feat/v5-pdac-deterministic-validation` unguarded against newly introduced schema, section, citation, or `SEC-REQ`/`PRIV-REQ` regressions during Waves 1–2.
- **Option 3 (Selected): Closed upstream `v1alpha2` schema parity + isolated `QR`-aligned `SEC-REQ`/`PRIV-REQ` + RFC 0038 raw-LF SHA-256 with explicit `aisdlc pdac recite` + body polarity tags `[<STATE-ID> -> NOMINAL | FAIL]` + mechanical v5 migration with shrink-only `pdac-v5-ratchet.json`**.

## 3. Decision
We adopt **Option 3** across `CMP-083-PDAC-V03-ENGINE`, `CMP-053-MIGRATE-ENGINE`, and `CMP-CLI`:
1. **Closed `prodshape v1alpha2` Registry & Isolated `QR` Security/Privacy Parity**:
   - Install verbatim upstream `v1alpha2` closed schemas (`additionalProperties: false`) in `schemas/product/`, pre-registering `common.schema.json` (`urn:product-definition-as-code:schema:common:v1alpha2`) in `Ajv2020({ allowUnionTypes: true })`, and harden YAML parsing to reject anchors, aliases, merge keys, custom tags, and duplicate keys (`SEC-REQ-083-01`).
   - Align `schemas/security/security-req.schema.json` and `schemas/privacy/privacy-req.schema.json` structurally to `QR-*` (`quality-attribute`, `applies-to: [JRN|UC|BC|LC]`, `verification`), keeping `SEC-REQ-*` and `PRIV-REQ-*` isolated in `security/` and `privacy/` outside `product/` so strict `product/` discovery never emits `PRODUCT003`.
2. **RFC 0038 Raw-LF Byte SHA-256 Unification & Explicit `aisdlc pdac recite`**:
   - Compute all PDaC and `.feature` digests over complete raw file bytes with only `0x0D 0x0A` and lone `0x0D` normalized to `0x0A` in lossless `latin1` byte space (`contentDigestBytes`), removing section stripping and dual-digest fallbacks.
   - Remove `syncPdacDigests` from `aisdlc check --fix`; expose `aisdlc pdac recite [target]` guarded against protected branches (`main`, `master`, `release/*`) and jailed inside `fs.realpathSync(repoRoot)` (`SEC-REQ-083-02`, `SEC-REQ-083-03`).
3. **Body Polarity Tags Preserving 100% `domain-lifecycle.schema.json` Parity**:
   - Keep `schemas/product/domain-lifecycle.schema.json` 100% byte-compatible with upstream `v1alpha2` (`states[]` holds only `id`, `title`, `initial`, `terminal`), and classify terminal polarity deterministically in `## State Semantics` / `## Semántica de Estados` via closed `[<STATE-ID> -> NOMINAL]` and `[<STATE-ID> -> FAIL]` tags (`AISDLC002`), paired with reverse-BFS deadlock detection (`AISDLC003`), closed bilingual `en`/`es` section checks (`PRODUCT009`, `AISDLC001`), and removal of `*_KEYWORDS` regex heuristics (`AISDLC008`).
4. **Mechanical Repository Migration & Shrink-Only `pdac-v5-ratchet.json`**:
   - Mechanically migrate all 150 pre-existing repository artifacts via `aisdlc migrate` + `aisdlc pdac recite` so 100% of `PRODUCT*` codes (including all 23 `SEC-REQ-*` and 2 `PRIV-REQ-*`) and `AISDLC001`–`003` block globally with 0 errors immediately, while `pdac-v5-ratchet.json` acts strictly as a frozen, monotonic shrink-only ceiling (`<= 49` legacy `UC-*` for `AISDLC004` and `<= 82` legacy requirements for `AISDLC008`), excluding `UC-083` (`*-083-*`) and any new/modified artifacts until pruned to `0` across `#254` and `#257`.
   - Enforce `PRIV-REQ-083-01` across all diagnostics, evidence manifests, and `.backup/` manifests by emitting only `repoRoot`-relative POSIX paths and RFC 6901 JSON Pointers without echoing scalar values.

## 4. Consequences
- **Positive**: 100% upstream `prodshape v1alpha2` compatibility, byte-identical digests and Unicode code-point sorted diagnostics across Windows CRLF and Linux LF, zero silent drift masking, zero regex keyword heuristics, and zero new third-party runtime dependencies (`ajv`, `ajv-formats`, `js-yaml`, Node `crypto`/`fs` already permissive under `license-policy.yaml`).
- **Trade-offs**: Operators must explicitly run `aisdlc pdac recite` after intentional upstream specification edits, and legacy `49` `UC-*` / `82` requirement artifacts carry a tracked shrink-only ratchet debt until `#254` and `#257` complete.
