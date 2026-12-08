---
id: CHG-083-PDAC-V03-CORE
type: spec-change-proposal
title: "PDaC v0.3 Deterministic Core, Closed Schemas, Bilingualism, and QR-Aligned Security/Privacy"
status: draft
version: "1.0.0"
schema-version: "1.0"
date: "2026-12-01"
author: "agent-system-architect"
handoff: "HOF-CHG-083-PDAC-V03-CORE"
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:64a99598f8919a0842d59e9ef43d0d9bc00282eb3c2efb7bc8de377891c7fc24
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:9e8d94954998c7cb00115490070b54b254bc6aa1fc0fcaab8dfe2b0a394df481
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:044d83c22d3d38c3f8ace394d1583639902a06e1f7b043996828f5ca27893935
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:e3930503b34c20b43628c2f2412649b4f96ebacb4f669e06c98b31fbbb8ae391
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:6abc2e521e44e2c9f78ff21797dff2d983be0bfa86d0de9bd89098a7598fb9e5
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:6988348f23b9ddc98247df8ccc53c6895f71442af70377d2f7dca3e7e68aa2da
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:8a019d20c4d21f98c8715d60b7c18d79f1c477b896bacbf6c975ac0d27efe2f9
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:5663764749746170278ac7f334043c37ea9f7cc91f7a397a2509f36dce51cafe
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:17ab6ee604103f3c0df57867f09c95a38137281c55c3dad73ee5c2290a255f51
  - id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
    digest: sha256:8ced0a493d8fb5d445695ed56a8bb9ac61ad3c01790acdf8d29ba551365c7fa7
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:f18d556e4260664bf9b7ee63094b66aee762bbde2bd3741d2e7876ec03bc2a52
  - id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
    digest: sha256:5b0fdfe6131a0a8f2dbb0429bfde1459cb5d575862c3e493b33179955caf8fd8
  - id: ADR-083-PDAC-V03-DETERMINISTIC-CORE
    digest: sha256:4c1e965ce2cee5977f5d83e4a9f26db60ea5ada67c83ed1c51557470def9c21f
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
