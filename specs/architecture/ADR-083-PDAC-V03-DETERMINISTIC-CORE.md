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
  - CMP-MCP-SERVER
  - CMP-053-MIGRATE-ENGINE
  - CMP-083-PDAC-V03-ENGINE
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:2feaa6eec9a4f31820cbd12218e0e37f26b998238a81dd5f8d12e3f3b4f850ee
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:2c2ecf2ec0ab6dd8c156eb5696145f7212f226c31158b1c048110d40385cb4f4
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:73d4747e8ba8b7a4d6b67ef7283e2b4761adc53ec56bbdbebefc8f910193ed5c
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:193438d9406c2ff8fc1af310aeae3dfd2d2ee83002d1b15e7511844f3d437850
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:c36e9852a7ac43c9d2e47703405fdaad92587ac47aef9ddf7637405e8017e0ba
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:9c8a1b827069736e8158270a4db05a69d7e4754bc9ee1114f877b4ce286747d0
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:c7987f61bf58a88aa050f335e81791e05aedc210392fdd0169734fd78d2315b9
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:12cb40947cd13f59616ebc38476caa1baef36b3b433060af86858e77c7130d59
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:01e9b112d11cefbe7b12346898519b8653828d6c3728558856d65d94644a5f4f
  - id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
    digest: sha256:90c0bc663e9721fcbf9f9b7fbfae5c7f78e52745c0f466abbed239ac520f3aff
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:c339a0109f45ca343606b3979e1367d278a4b421a6de79174b1cfa80e5b052aa
  - id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
    digest: sha256:cdd9619abf43f31f34e12225df89fec40b78e7562cdcec40912d75da3200d6be
-->

# ADR-083: Adopt Closed PDaC v0.3 Core, RFC 0038 Raw-LF Digests, Lifecycle Polarity Tags, and Shrink-Only v5 Ratchet

## 1. Context and Problem Statement
Prior to AI-SDLC v5 (`CHG-083`), specification verification suffered from four architectural sources of non-determinism and silent drift:
1. Permissive legacy JSON Schemas (`requirement.schema.json`, `term.schema.json`) diverged from upstream `juangcarmona/productshape` `v1alpha2`, lacked closed `additionalProperties: false` contracts for `SB-*` and `LC-*`, left `task-plan` (`tasks.md`) unmapped in `schemas.ts`, and modeled `SEC-REQ-*`/`PRIV-REQ-*` inconsistently with `QR-*`.
2. `pdac-graph.ts` stripped `Revision History` prose before hashing and accepted dual `digest`/`rawDigest` fallbacks, while `aisdlc check --fix` and MCP tools (`sdd_check_fix`, `verify_pdac({ autoSync: true })`) silently rewrote stale `sha256` pins (`ABUSE-083-02`), masking upstream specification drift.
3. Enforcing `AISDLC002` (requiring both nominal and failure terminal states in `LC-*`) and `AISDLC004` (1:1 `SB-*` coverage of nominal and `[FAIL-j]` paths) risked forking `domain-lifecycle.schema.json` and `structured-behaviour.schema.json` if custom frontmatter properties were added.
4. `testing-coverage.ts` relied on fragile regex prose heuristics (`NOMINAL_KEYWORDS`, `BOUNDARY_KEYWORDS`, `INVALID_KEYWORDS`) and untagged `Scenario`/`Scenario Outline` fallbacks, while migrating `138` pre-`CHG-083` root artifacts and `8` `examples/sentinel-core/` artifacts required avoiding synthetic domain state machines before `#254` and `#257`.

## 2. Evaluated Architectural Options
- **Option 1: Fork upstream `prodshape` schemas and keep auto-recite in `check --fix` / `sdd_check_fix`**: Rejected. Forking `domain-lifecycle.schema.json` or `structured-behaviour.schema.json` breaks upstream `prodshape validate` compatibility (`PRODUCT002` on custom keys), and keeping auto-recite in CLI/MCP perpetuates silent drift masking.
- **Option 2: Report-only PDaC v0.3 warning mode until `#254` and `#257` complete**: Rejected. Leaves `feat/v5-pdac-deterministic-validation` unguarded against newly introduced schema, section, citation, or `SEC-REQ`/`PRIV-REQ` regressions during Waves 1–2.
- **Option 3 (Selected): Closed upstream `v1alpha2` schema parity + isolated `QR`-aligned `SEC-REQ`/`PRIV-REQ` + RFC 0038 raw-LF SHA-256 with explicit `aisdlc pdac recite` (CLI & MCP parity) + single-polarity `[<STATE-ID> -> NOMINAL | FAIL]` and `[COVERS: NOMINAL | FAIL-j]` body markers + mechanical v5 migration with immutable shrink-only `pdac-v5-ratchet.json`**.

## 3. Decision
We adopt **Option 3** across `CMP-083-PDAC-V03-ENGINE`, `CMP-053-MIGRATE-ENGINE`, `CMP-CLI`, and `CMP-MCP-SERVER`:
1. **Closed `prodshape v1alpha2` Registry, Safe Pre-Lexed YAML & Isolated `QR` Security/Privacy Parity**:
   - Install verbatim upstream `v1alpha2` closed schemas (`additionalProperties: false`) in `schemas/product/`, pre-registering `common.schema.json` (`urn:product-definition-as-code:schema:common:v1alpha2`) in `Ajv2020({ allowUnionTypes: true })`, map `'task-plan'` to `schemas/sdd/tasks.schema.json` (`^TSK-[0-9]{3,}(-[A-Z0-9]+)*$`), and enforce a shared YAML-scalar/comment-aware pre-lexer (`<= 256 KiB`, rejecting structural `&anchor`, `*alias`, `!tag`, and unquoted `<<:` before `yaml.JSON_SCHEMA` `yaml.load`, plus duplicate-key and `__proto__`/`constructor`/`prototype` rejection across all verifiers per `SEC-REQ-083-01`).
   - Align `schemas/security/security-req.schema.json` and `schemas/privacy/privacy-req.schema.json` structurally to `QR-*` (`quality-attribute`, `applies-to: [JRN|UC|BC|LC]`, `verification`), keeping `SEC-REQ-*` and `PRIV-REQ-*` isolated in `security/` and `privacy/` outside `product/` so strict `product/` discovery never emits `PRODUCT003`.
2. **RFC 0038 Raw-LF Byte SHA-256 Unification, CLI/MCP Anti-Silent-Recite Parity & Fail-Closed Branch/FS Guards**:
   - Compute all PDaC and `.feature` digests over complete raw file bytes with only `0x0D 0x0A` and lone `0x0D` normalized to `0x0A` in lossless `latin1` byte space (`contentDigestBytes`), removing section stripping and dual-digest fallbacks.
   - Remove `syncPdacDigests` from BOTH `aisdlc check --fix` (`CMP-CLI`) AND MCP `sdd_check_fix` (`CMP-MCP-SERVER`), remove unguarded `autoSync` from MCP `verify_pdac`, and expose `aisdlc pdac recite [target]` failing closed (`exit 1`, zero `branchOverride` parameter) on `main`, `master`, `release/*`, or detached/unknown `HEAD`, jailed via all-ancestor `fs.realpathSync` containment inside `repoRoot` with an explicit post-`realpathSync` `.git/` denylist (`SEC-REQ-083-02`, `SEC-REQ-083-03`).
3. **50 Non-OpenSpec `PRODUCT*` Validators, Body Markers Preserving 100% Upstream Schema Parity & Zero Heuristics**:
   - Execute all **50 non-OpenSpec `PRODUCT*` validators** (`PRODUCT001`–`113` excluding OpenSpec-only `PRODUCT068`–`069`), stripping fenced code blocks and HTML comments before Markdown section/token scanning (`PRODUCT009`, `PRODUCT108`, `AISDLC001`–`004`).
   - Keep `domain-lifecycle.schema.json` and `structured-behaviour.schema.json` 100% byte-compatible with upstream `v1alpha2`: classify `LC-*` terminal polarity via strict 1-to-1 single-polarity `[<STATE-ID> -> NOMINAL | FAIL]` tags on `terminal: true` states in `## State Semantics` / `## Semántica de Estados` (`AISDLC002`) with reverse-BFS deadlock detection (`AISDLC003`), verify 1:1 `UC-*` `[PRE-k]`/`[FAIL-j -> PRE-k | BR-*]` coverage via `[COVERS: NOMINAL | FAIL-j]` under `## Intent` / `## Intención` in `SB-*` (`AISDLC004`), and delete `*_KEYWORDS` regexes plus untagged `Scenario`/`Scenario Outline` fallbacks in `testing-coverage.ts` while aligning `gherkin.ts`, `traceability.ts`, `duplicates.ts`, and `integration.ts` (`AISDLC008`).
4. **Mechanical Repository + Example Migration, Immutable Shrink-Only `pdac-v5-ratchet.json` & Data Minimization**:
   - Mechanically migrate all **`138` pre-`CHG-083` root artifacts** (yielding `25` root `SEC-REQ-*` [`22` legacy + `3` `083`] and `3` root `PRIV-REQ-*` [`2` legacy + `1` `083`] with 0 PDaC errors) and **`8` `examples/sentinel-core/` governed artifacts** via jailed `aisdlc migrate` (using two-step `git mv` / index-synced lowercase renames and case-restoring NTFS rollback) + `aisdlc pdac recite`.
   - Enforce `pdac-v5-ratchet.json` via an immutable compiled `ReadonlySet<string>` (`48` root legacy `UC-*` on `AISDLC004` and `79` root legacy requirements on `AISDLC008`; `1` `UC-*` and `3` requirements in `examples/sentinel-core/`), Git-base monotonic subset verification ($E_{\text{curr}} \subseteq E_{\text{base}}$), and Gate 10 `PROTECTED_BYPASS_PATTERNS` protection, excluding all `*-083-*` artifacts.
   - Enforce `PRIV-REQ-083-01` across all diagnostics (`schemas.ts` `KEYWORD_FORMATTERS` and `pdac/schema-registry.ts`), evidence manifests, and `.backup/` manifests by emitting only `repoRoot`-relative POSIX paths and RFC 6901 JSON Pointers without interpolating raw `err.data` scalars.

## 4. Consequences
- **Positive**: 100% upstream `prodshape v1alpha2` compatibility, byte-identical digests and Unicode code-point sorted diagnostics across Windows CRLF and Linux LF, full CLI + MCP anti-drift parity, zero regex/untagged heuristics, and zero new third-party runtime dependencies (`ajv`, `ajv-formats`, `js-yaml`, Node `crypto`/`fs` already permissive under `license-policy.yaml`).
- **Trade-offs**: Operators must explicitly run `aisdlc pdac recite` on a named working branch after intentional upstream specification edits, and the `48` root legacy `UC-*` / `79` root legacy requirements (plus `1` `UC-*` / `3` requirements in `examples/sentinel-core/`) carry tracked shrink-only ratchet debt until `#254` and `#257` complete.
