---
id: CMP-083-PDAC-V03-ENGINE
type: component
title: Deterministic PDaC v0.3 Core Validation, Digest, and Policy Engine
status: proposed
version: 0.1.0
schema-version: '1.0'
level: 2
bounded-context: BC-AI-SDLC-GOVERNANCE
parent-component: CMP-CORE
implementation-type: dll
hosted-in-enclave: SEC-ENC-DMZ
implements-use-cases:
  - UC-083-PDAC-V03-CORE
satisfies-requirements:
  - FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
  - FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
  - FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
  - FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
  - FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
  - SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
  - SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
  - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
  - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
interfaces:
  - name: PDaC v0.3 Schema Registry & Diagnostic Validation API
    protocol: In-Process API
    contract-spec: specs/changes/active/chg-083-pdac-v03-core/design.md
  - name: RFC 0038 Raw-LF Byte Digest & Explicit Recite API
    protocol: In-Process API
    contract-spec: specs/changes/active/chg-083-pdac-v03-core/design.md
  - name: AI-SDLC Policy & Shrink-Only v5 Ratchet Verifier API
    protocol: In-Process API
    contract-spec: specs/changes/active/chg-083-pdac-v03-core/design.md
supersedes: null
superseded-by: null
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

# CMP-083-PDAC-V03-ENGINE: Deterministic PDaC v0.3 Core Validation, Digest, and Policy Engine

## 1. Responsibility and Hexagonal Boundaries (Ports & Adapters)
`CMP-083-PDAC-V03-ENGINE` is the Level 2 subsystem inside `CMP-CORE` (`packages/core/src/pdac/` and `packages/core/src/verifiers/{schemas,pdac-graph,bdd-runner,testing-coverage}.ts`) that implements the closed PDaC v0.3 (`v1alpha2`) deterministic validation core, RFC 0038 raw-LF SHA-256 digests, `QR`-aligned `SEC-REQ-*`/`PRIV-REQ-*` governance, AI-SDLC v5 semantic policies (`AISDLC001`–`004`, `AISDLC008`), and the shrink-only `pdac-v5-ratchet.json` gate.

Following **Modular & Hexagonal Architecture (Ports & Adapters)** and **Simplicity First (YAGNI)**:
- **Pure Domain / Validation Core (`packages/core/src/pdac/`)**: Zero filesystem or subprocess I/O; single-responsibility pure modules (`digest.ts`, `diagnostics.ts`, `yaml-frontmatter.ts`, `bilingual-sections.ts`, `schema-registry.ts`, `validators-baseline.ts`, `validators-changes-config.ts`, `validators-citations-evidence.ts`, `validators-aisdlc-policy.ts`, `v5-ratchet.ts`) constrained strictly to Cyclomatic Complexity $\le 10$, Cognitive Complexity $\le 15$, Maintainability Index $\ge 50$, and Function Length $\le 40$ lines.
- **Inbound / Driving Adapters (`CMP-CLI` & `CMP-MCP-SERVER`)**: `aisdlc verify pdac`, `aisdlc verify schemas`, `aisdlc verify all`, `aisdlc pdac recite`, and `aisdlc check --fix` invoke `CMP-083-PDAC-V03-ENGINE` without embedding domain validation logic in CLI command handlers.
- **Outbound / Driven Adapters (`verifiers/pdac-graph.ts` & `CMP-053-MIGRATE-ENGINE`)**: Confined `repoRoot` filesystem discovery (`fs.realpathSync` jail), protected-branch Git inspection (`main`, `master`, `release/*`), and POSIX-relative path projection stripping OS host usernames (`PRIV-REQ-083-01`).

## 2. Internal Component Structure (Mermaid)

```mermaid
flowchart TD
    subgraph Driving["Driving Adapters (@aisdlc/cli & @aisdlc/mcp)"]
        CLI_VERIFY["aisdlc verify pdac | schemas | all"]
        CLI_RECITE["aisdlc pdac recite [target]"]
        CLI_CHECK["aisdlc check --fix (no silent recite)"]
    end

    subgraph Core["CMP-083-PDAC-V03-ENGINE (@aisdlc/core/src/pdac)"]
        YAML_SAFE["yaml-frontmatter.ts (Safe YAML, <=256 KiB, 0 anchors/dups)"]
        SCHEMA_REG["schema-registry.ts (Ajv2020 v1alpha2 + common URN + QR SEC/PRIV)"]
        SECTIONS["bilingual-sections.ts (Closed EN/ES ## table, PRODUCT009 & AISDLC001)"]
        DIGEST["digest.ts (RFC 0038 raw-LF bytes SHA-256)"]
        PROD_VAL["validators-*.ts (All non-OpenSpec PRODUCT001-113 + RFC 6901)"]
        AISDLC_VAL["validators-aisdlc-policy.ts (AISDLC002-004, AISDLC008)"]
        RATCHET["v5-ratchet.ts (Shrink-only legacy AISDLC004/008 ceiling)"]
    end

    subgraph Driven["Driven FS & Git Adapters"]
        FS_JAIL["fs.realpathSync repoRoot Confinement + POSIX Relative Paths"]
        GIT_GUARD["Protected-Branch Guard (main | master | release/*)"]
    end

    CLI_VERIFY --> PROD_VAL
    CLI_VERIFY --> AISDLC_VAL
    CLI_VERIFY --> RATCHET
    CLI_RECITE --> DIGEST
    CLI_RECITE --> FS_JAIL
    CLI_RECITE --> GIT_GUARD
    CLI_CHECK --> SCHEMA_REG
    YAML_SAFE --> SCHEMA_REG
    SCHEMA_REG --> PROD_VAL
    SECTIONS --> PROD_VAL
    SECTIONS --> AISDLC_VAL
    DIGEST --> PROD_VAL
```
