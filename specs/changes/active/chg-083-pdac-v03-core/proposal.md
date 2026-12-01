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
  - id: ADR-083-PDAC-V03-DETERMINISTIC-CORE
    digest: sha256:a0dc574bbb3a9f6fa23b4519007d35eaf855b14d818e8f0c2213b6efe9089252
---

# Change Proposal: CHG-083-PDAC-V03-CORE

## 1. Motivation and Bounded Scope (`1 UC-* = 1 CHG-*`)
`CHG-083-PDAC-V03-CORE` (`profile: major`, Wave 0 / `#256` on `feat/v5-pdac-deterministic-validation`) delivers `UC-083-PDAC-V03-CORE` to replace permissive v4 frontmatter schemas, section-stripping SHA-256 digests, silent `aisdlc check --fix` digest rewrites, and `*_KEYWORDS` regex heuristics with a deterministic, platform-independent **PDaC v0.3 (`v1alpha2`)** validation engine across `@aisdlc/core` and `@aisdlc/cli`:

1. **Closed `v1alpha2` Schema Family & `QR`-Aligned Security/Privacy Isolation (`FR-083-01`, `SEC-REQ-083-01`, `PRIV-REQ-083-01`)**:
   - Install verbatim closed `juangcarmona/productshape` `v1alpha2` JSON Schemas (`common.schema.json`, 11 product artifact schemas keeping `domain-lifecycle.schema.json` 100% byte-compatible with upstream, `verification-evidence.schema.json`, `citation-sidecar.schema.json`, `product-change.schema.json`, `config.schema.json`), align `security-req.schema.json` and `privacy-req.schema.json` to the `QR-*` verification contract (`quality-attribute`, `applies-to`, `verification`) isolated in `security/` and `privacy/` with `0` PDaC errors, and harden YAML parsing against anchors, aliases, merge keys, custom tags, and duplicate keys.
2. **RFC 0038 Raw-LF Byte SHA-256 Unification & Explicit `aisdlc pdac recite` (`FR-083-02`, `SEC-REQ-083-02`)**:
   - Unify `pdac-graph.ts` and `bdd-runner.ts` onto lossless `latin1` raw-LF byte normalization (`/\r\n?/g` -> `\n`), forbid automatic citation re-pinning in `aisdlc check --fix`, and expose branch-guarded `aisdlc pdac recite [target]`.
3. **Deterministic `PRODUCT001`–`113` Validators & Homogeneous Bilingual (`en`/`es`) Sections (`FR-083-03`)**:
   - Implement all non-OpenSpec `PRODUCT001`–`113` validators (all 42 core model/citation/evidence/lifecycle codes + 8 change-overlay/config codes = 50 total non-OpenSpec codes, excluding only external CLI `PRODUCT068`–`069`) with RFC 6901 JSON Pointers (zero scalar value echo per `PRIV-REQ-083-01`), Unicode code-point sorting, and closed homogeneous `en` or `es` `##` headings (`PRODUCT009`, `AISDLC001`).
4. **4-Role `LC-*` Topology, Reverse-BFS Liveness, `[FAIL -> PRE | BR]` Coverage & Zero Heuristics (`FR-083-04`)**:
   - Enforce `AISDLC002` (`[<STATE-ID> -> NOMINAL | FAIL]` body polarity tags), `AISDLC003` (deadlock-free `LC-*` liveness), `AISDLC004` (`[PRE-k]` and `[FAIL-j -> PRE-k | BR-*]` 1:1 `SB-*` coverage), and `AISDLC008` (`verification[].scenario-ref` + deletion of `NOMINAL_KEYWORDS`, `BOUNDARY_KEYWORDS`, `INVALID_KEYWORDS` from `testing-coverage.ts`).
5. **Mechanical Repository Migration, Shrink-Only `pdac-v5-ratchet.json` & Native `UC-083` Model (`FR-083-05`, `SEC-REQ-083-03`)**:
   - Mechanically migrate all 150 pre-existing repository artifacts via jailed `aisdlc migrate` + `aisdlc pdac recite`, enforce immediate global blocking with shrink-only `pdac-v5-ratchet.json` (`<= 49` legacy `UC-*` for `AISDLC004`, `<= 82` legacy requirements for `AISDLC008`), and author `UC-083` (`TERM-083-*`, `LC-083-*`, `SB-083-*`, `BR-083-*`, `FR-083-*`, `SEC-REQ-083-*`, `PRIV-REQ-083-*`) natively outside `pdac-v5-ratchet.json`.

## 2. Evaluated External Dependencies (`license-policy.yaml`)
- **Zero new runtime or development third-party dependencies are introduced**.
- Implementation reuses already-approved permissive packages in `@aisdlc/core` and `@aisdlc/cli` (`ajv` MIT, `ajv-formats` MIT, `js-yaml` MIT, `commander` MIT, `picocolors` ISC) and Node.js standard library modules (`node:crypto`, `node:fs`, `node:path`, `node:child_process`), 100% compliant with `license-policy.yaml` (`permissive_free: ALLOW`).
