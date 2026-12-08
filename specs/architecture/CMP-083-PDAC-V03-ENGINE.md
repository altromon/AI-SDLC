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
  - name: PDaC v0.3 Schema Registry & 50 Non-OpenSpec PRODUCT* Diagnostic Validation API
    protocol: In-Process API
    contract-spec: specs/changes/active/chg-083-pdac-v03-core/design.md
  - name: RFC 0038 Raw-LF Byte Digest & Branch-Guarded Explicit Recite API
    protocol: In-Process API
    contract-spec: specs/changes/active/chg-083-pdac-v03-core/design.md
  - name: AI-SDLC v5 Policy & Immutable Shrink-Only Ratchet Verifier API
    protocol: In-Process API
    contract-spec: specs/changes/active/chg-083-pdac-v03-core/design.md
supersedes: null
superseded-by: null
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
---

# CMP-083-PDAC-V03-ENGINE: Deterministic PDaC v0.3 Core Validation, Digest, and Policy Engine

## 1. Responsibility and Hexagonal Boundaries (Ports & Adapters)
`CMP-083-PDAC-V03-ENGINE` is the Level 2 subsystem inside `CMP-CORE` (`packages/core/src/pdac/` and `packages/core/src/verifiers/{schemas,pdac-graph,bdd-runner,gherkin,testing-coverage,traceability,duplicates,progressive-friction}.ts`) that implements the closed PDaC v0.3 (`v1alpha2`) deterministic validation core (all 50 non-OpenSpec `PRODUCT*` validators), RFC 0038 raw-LF SHA-256 digests, `QR`-aligned `SEC-REQ-*`/`PRIV-REQ-*` governance, AI-SDLC v5 semantic policies (`AISDLC001`–`004`, `AISDLC008`), and the immutable shrink-only `pdac-v5-ratchet.json` gate.

Following **Modular & Hexagonal Architecture (Ports & Adapters)** and **Simplicity First (YAGNI)**:
- **Pure Domain / Validation Core (`packages/core/src/pdac/`)**: Zero filesystem or subprocess I/O; single-responsibility pure modules (`digest.ts`, `diagnostics.ts`, `yaml-frontmatter.ts` with scalar/comment-aware pre-lexer, `bilingual-sections.ts` with code-fence/HTML-comment stripper, `schema-registry.ts`, `validators-baseline.ts`, `validators-changes-config.ts`, `validators-citations-evidence.ts`, `validators-aisdlc-policy.ts`, `v5-ratchet.ts`) constrained strictly to Cyclomatic Complexity $\le 10$, Cognitive Complexity $\le 15$, Maintainability Index $\ge 50$, and Function Length $\le 40$ lines.
- **Inbound / Driving Adapters (`CMP-CLI` & `CMP-MCP-SERVER`)**: `aisdlc verify pdac | schemas | all`, `aisdlc pdac recite [target]`, `aisdlc check --fix`, and MCP tools `sdd_check_fix` / `verify_pdac` invoke `CMP-083-PDAC-V03-ENGINE` with full anti-silent-recite parity (`check --fix` and `sdd_check_fix` never rewrite digests; `verify_pdac` removes unguarded `autoSync`).
- **Outbound / Driven Adapters (`verifiers/pdac-graph.ts`, `adapters/sdd/integration.ts`, & `CMP-053-MIGRATE-ENGINE`)**: All-ancestor `fs.realpathSync` `repoRoot` confinement with explicit post-`realpathSync` `.git/` denylist, fail-closed Git symbolic-ref inspection (rejecting `main`, `master`, `release/*`, and detached/unknown `HEAD` with zero `branchOverride`), `v1alpha2`-safe SDD promotion, and POSIX-relative path projection stripping OS host usernames and scalar `err.data` echoes (`PRIV-REQ-083-01`).

## 2. Internal Component Structure (Mermaid)

```mermaid
flowchart TD
    subgraph Driving["Driving Adapters (CMP-CLI & CMP-MCP-SERVER)"]
        CLI_VERIFY["aisdlc verify pdac | schemas | all & MCP verify_pdac (0 autoSync)"]
        CLI_RECITE["aisdlc pdac recite [target]"]
        CLI_CHECK["aisdlc check --fix & MCP sdd_check_fix (0 silent recite)"]
    end

    subgraph Core["CMP-083-PDAC-V03-ENGINE (@aisdlc/core/src/pdac & verifiers)"]
        YAML_SAFE["yaml-frontmatter.ts (Scalar/Comment Pre-Lexer + JSON_SCHEMA <=256 KiB)"]
        SCHEMA_REG["schema-registry.ts & schemas.ts (Ajv2020 v1alpha2 + QR + task-plan, 0 err.data echo)"]
        SECTIONS["bilingual-sections.ts (Fence/Comment Stripper + Closed EN/ES ## Table)"]
        DIGEST["digest.ts (RFC 0038 raw-LF bytes SHA-256)"]
        PROD_VAL["validators-*.ts (50 non-OpenSpec PRODUCT001-113 + RFC 6901)"]
        AISDLC_VAL["validators-aisdlc-policy.ts (AISDLC002-004, AISDLC008 + downstream verifiers)"]
        RATCHET["v5-ratchet.ts (Immutable ReadonlySet + Git-base subset + Gate 10 guard)"]
    end

    subgraph Driven["Driven FS & Git Adapters"]
        FS_JAIL["All-Ancestor realpathSync Jail + .git/ Denylist + POSIX Relative Paths"]
        GIT_GUARD["Symbolic-Ref Guard (rejects main | master | release/* | detached HEAD)"]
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
