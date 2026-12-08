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
pdac-scope: cited
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:01752f3e183b8498da37f0501768f07ac34308654641a425c7cc7b891a8edd22
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:123746357326070006a5dfd7b35d1587e15c777bddc40d54c8e0e262a7b7fdeb
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:68e26e990190f46942b3eebd8d0073c394f79c480d4968fe1c359b8f13fe9540
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:9f0732cdcf0d50264fdc7e45e724aaaca9a0a45651a19e728a71d3ade0c53281
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:e0a0dace2dd09bc5ca5fae88aa2e53f35190cb862e921bc75045469a62c6873a
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:cb2d23983e2bfe60342a04081e5cb7188c35e4e875f5f65cca8f8de5b8f46e7b
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:0919651d26cc858483d654e69f29703bc6021c59e270aec74de163f528e9715a
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:f01639036ddee2fc3290070ce86da7652d946238fc394d1e9628409daf306090
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:5ad8ea84596bcd80f4728d0bd7071182601b4ac1e284b8480fd6db809d115053
  - id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
    digest: sha256:dffb12bb67a98abdf14c0261cfe7514304b6d8f13ba0a3210f6dc41c63337070
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:10cd9ba31ee53abc42207cdfa47e0d6a86984cfa9e0d388ade7406c64e11079f
  - id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
    digest: sha256:f3ae73eb5af5977754d784d791be1b632cc324c22eb25e561a3d6666cc544a53
  - id: ADR-083-PDAC-V03-DETERMINISTIC-CORE
    digest: sha256:e94f644807cfad4c1f20d6089323b0aea84780fad51cc0cd7907d619d2ca1daa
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
