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
