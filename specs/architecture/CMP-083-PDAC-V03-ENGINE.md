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
