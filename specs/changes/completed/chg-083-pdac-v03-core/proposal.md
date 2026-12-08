---
id: CHG-083-PDAC-V03-CORE
type: spec-change-proposal
title: PDaC v0.3 Deterministic Core, Closed Schemas, Bilingualism, and QR-Aligned Security/Privacy
status: applied
version: 1.0.0
schema-version: '1.0'
date: '2026-12-01'
author: agent-system-architect
handoff: HOF-CHG-083-PDAC-V03-CORE
pdac-scope: cited
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:123746357326070006a5dfd7b35d1587e15c777bddc40d54c8e0e262a7b7fdeb
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:68e26e990190f46942b3eebd8d0073c394f79c480d4968fe1c359b8f13fe9540
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:37c00f04feeead7b541430e6e5088d663a10d089edb1176a7d015f95966a8216
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:2d182f09e89ea600a55ae2bdb42859e1fe4bf91cf6ce079d6f090cfac7194e47
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:07819185001f83cfb56833d30c29a2e38259cd18d45b71ca4329946c6a5ff09e
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:db1257f5d2de2a5f214bf8f376f8a2f8a152cab93aacf8960069bb52c9decdb7
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:208421c6d7711df44740bb1be9df69faf12a8f64808547e10b923e1e21f956a0
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:15aa0da8791c89db9a0303d7af91d2eba6bc949360804ed317a2413dba072b7f
  - id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
    digest: sha256:c435968d110d89ccfa7d8a52570619bc5d4de9c32ac589eec2cb7c8b636b2fcc
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:2e8d0cd8c91f67f42899d4f9104b83992bdd2355e1d939532c9a68c3eb3e95f1
  - id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
    digest: sha256:5cd9ad7f81110fe1706a25b51f40e97eb145eaba4fba4ac9d2343e210ea12474
  - id: ADR-083-PDAC-V03-DETERMINISTIC-CORE
    digest: sha256:6518469164e54fd3879dd21de21274d5595d54bf399a683a69fccdbf41c897e5
---


# Change Proposal: CHG-083-PDAC-V03-CORE

## 1. Motivation and Bounded Scope (`1 UC-* = 1 CHG-*`)
`CHG-083-PDAC-V03-CORE` (`profile: major`, Wave 0 / `#256` on `feat/v5-pdac-deterministic-validation`) delivers `UC-083-PDAC-V03-CORE` to replace permissive v4 frontmatter schemas, section-stripping SHA-256 digests, silent CLI/MCP digest rewrites, and `*_KEYWORDS` / untagged BDD fallbacks with a deterministic, platform-independent **PDaC v0.3 (`v1alpha2`)** validation engine across `@aisdlc/core`, `@aisdlc/cli`, and `@aisdlc/mcp`:

1. **Closed `v1alpha2` Schema Family, Safe Pre-Lexed YAML & `QR`-Aligned Security/Privacy Isolation (`FR-083-01`, `SEC-REQ-083-01`, `PRIV-REQ-083-01`)**:
   - Install verbatim closed `juangcarmona/productshape` `v1alpha2` JSON Schemas (`common.schema.json`, 11 product artifact schemas keeping `domain-lifecycle.schema.json` and `structured-behaviour.schema.json` 100% byte-compatible with upstream, `verification-evidence.schema.json`, `citation-sidecar.schema.json`, `product-change.schema.json`, `config.schema.json`), map `'task-plan'` to `schemas/sdd/tasks.schema.json` (`^TSK-[0-9]{3,}(-[A-Z0-9]+)*$`), align `security-req.schema.json` and `privacy-req.schema.json` to the `QR-*` verification contract (`quality-attribute`, `applies-to`, `verification`) isolated in `security/` and `privacy/` with `0` PDaC errors, eliminate `err.data` scalar echoing in `schemas.ts` and `pdac/schema-registry.ts`, and share a scalar/comment-aware YAML pre-lexer + `yaml.JSON_SCHEMA` parser across all verifiers.
2. **RFC 0038 Raw-LF Byte SHA-256 Unification, CLI/MCP Anti-Silent-Recite Parity & Explicit `aisdlc pdac recite` (`FR-083-02`, `SEC-REQ-083-02`)**:
   - Unify `pdac-graph.ts` and `bdd-runner.ts` onto lossless `latin1` raw-LF byte normalization (`/\r\n?/g` -> `\n`), remove automatic citation re-pinning from BOTH `aisdlc check --fix` (`@aisdlc/cli`) AND `sdd_check_fix` / `verify_pdac` (`@aisdlc/mcp`), and expose `aisdlc pdac recite [target]` failing closed on `main`, `master`, `release/*`, and detached/unknown `HEAD` with zero `branchOverride` backdoor.
3. **50 Non-OpenSpec `PRODUCT*` Validators & Fence/Comment-Safe Homogeneous Bilingual (`en`/`es`) Sections (`FR-083-03`)**:
   - Implement all **50 non-OpenSpec `PRODUCT*` validators (`PRODUCT001`–`113` excluding OpenSpec-only `PRODUCT068`–`069`)** with RFC 6901 JSON Pointers, Unicode code-point sorting, code-fence/HTML-comment stripping prior to body scanning, and closed homogeneous `en` or `es` `##` headings (`PRODUCT009`, `AISDLC001`).
4. **Single-Polarity 4-Role `LC-*` Topology, Reverse-BFS Liveness, `[COVERS: NOMINAL | FAIL-j]` Coverage & Downstream Gate Alignment (`FR-083-04`)**:
   - Enforce `AISDLC002` (1-to-1 single-polarity `[<STATE-ID> -> NOMINAL | FAIL]` tags on `terminal: true` states), `AISDLC003` (deadlock-free `LC-*` liveness), `AISDLC004` (`[PRE-k]` / `[FAIL-j -> PRE-k | BR-*]` and `[COVERS: NOMINAL | FAIL-j]` 1:1 `SB-*` coverage), and `AISDLC008` (`verification[].scenario-ref` + complete removal of `*_KEYWORDS` and untagged `Scenario`/`Scenario Outline` fallbacks in `testing-coverage.ts`, alongside `v1alpha2` alignment of `gherkin.ts`, `traceability.ts`, `duplicates.ts`, and `integration.ts`).
5. **Mechanical Repository + Example Migration, Immutable Shrink-Only `pdac-v5-ratchet.json` & Native `UC-083` Model (`FR-083-05`, `SEC-REQ-083-03`)**:
   - Mechanically migrate all **`138` pre-`CHG-083` root artifacts** (yielding `25` post-`083` root `SEC-REQ-*` [`22` legacy + `3` `083`] and `3` post-`083` root `PRIV-REQ-*` [`2` legacy + `1` `083`] with 0 PDaC errors) and **`8` `examples/sentinel-core/` governed artifacts** (`1` example `SEC-REQ-*` = 0 PDaC errors) via ancestor-jailed `aisdlc migrate` + `aisdlc pdac recite`, enforce immediate global blocking with an immutable `ReadonlySet` + Git-base subset + Gate 10-guarded `pdac-v5-ratchet.json` (`48` root legacy `UC-*` on `AISDLC004`, `79` root legacy requirements on `AISDLC008`; `1` `UC-*` and `3` requirements in `examples/sentinel-core/`), and author `UC-083` (`TERM-083-*`, `LC-083-*`, `SB-083-*`, `BR-083-*`, `FR-083-*`, `SEC-REQ-083-*`, `PRIV-REQ-083-01`) natively outside `pdac-v5-ratchet.json`.

## 2. Evaluated External Dependencies (`license-policy.yaml`)
- **Zero new runtime or development third-party dependencies are introduced**.
- Implementation reuses already-approved permissive packages in `@aisdlc/core`, `@aisdlc/cli`, and `@aisdlc/mcp` (`ajv` MIT, `ajv-formats` MIT, `js-yaml` MIT, `commander` MIT, `picocolors` ISC, `zod` MIT) and Node.js standard library modules (`node:crypto`, `node:fs`, `node:path`, `node:child_process`), 100% compliant with `license-policy.yaml` (`permissive_free: ALLOW`).
