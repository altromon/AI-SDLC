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
  - UC-084-GHERKIN-SB-LC-COMPILER
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - UC-091-OPERATIONAL-MANUALS-AND-SITE
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - UC-099-AST-ANTI-VACUOUS-TEST-GATE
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
  - FR-084-01-SB-LC-GHERKIN-COMPILER
  - FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
  - FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
  - FR-084-04-ROOT-BDD-CI-WIRING
  - SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
  - SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
  - SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
  - PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
  - FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
  - FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
  - FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
  - FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
  - SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
  - SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
  - PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
  - FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
  - SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
  - PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
  - FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
  - SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
  - PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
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
  - name: Architecture Verification Coverage & Code-Graph Boundary Fitness API
    protocol: In-Process API
    contract-spec: specs/changes/active/chg-098-architecture-verification-coverage/design.md
  - name: Polyglot AST Anti-Vacuous Test Quality Verifier API (Gate 16)
    protocol: In-Process API
    contract-spec: specs/changes/active/chg-099-ast-anti-vacuous-test-gate/design.md
supersedes: null
superseded-by: null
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
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:bf1ea824a353e54fa7df86b34ca8808ce38166c23c3e594bdfe1ac09c7d02520
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:d0e2082df98a1dd8008f9c6ccc277ab45b86f91fca9bb00ffb723e41d848f083
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:3dfe6c7d274812c412e7e742cafd19f1998b39e2e4e643818d50236af976ea44
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:31a82e0c07ad9d6edce249eb9aaa1ff7ee5afb53e5d9bb5668a4512225956bd0
  - id: UC-099-AST-ANTI-VACUOUS-TEST-GATE
    digest: sha256:e0e02916ae0e48ec82d1393debc3d82e20e7f7f73469d495c7387e901612ae2b
  - id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
    digest: sha256:57b79047e32c1cb0df733ed022ed5290fbe94db96fea5a658f00039a56a059f2
  - id: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
    digest: sha256:a1cea10631d2e964dda3d3eff7bdce948d19d010f723c8fc0c92cb476e054941
  - id: PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
    digest: sha256:acb7cc15f8b83c7e94b660b1f257d42613dea4b43cc23406cb08f6e7cfe27e5b
verification:
  - id: ARCH-VER-CMP-083-01
    kind: contract-test
    rule: "PDaC v0.3 engine enforces closed schemas, evidence attestation, and Gate 15 architecture verification."
    verified-by-tests:
      - packages/core/tests/architecture-verification.spec.ts
      - packages/core/tests/test-quality.spec.ts
architecture-boundaries:
  source-paths:
    - packages/core/src/pdac/**
    - packages/core/src/verifiers/architecture-verification.ts
    - packages/core/src/verifiers/test-quality.ts
    - packages/core/src/verifiers/test-quality-polyglot.ts
  forbidden-dependencies:
    - packages/cli/src/**
    - packages/mcp/src/**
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


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-30 | agent-system-architect | Map UC-099 / FR-099-001 / SEC-REQ-099-01 / PRIV-REQ-099-01 polyglot AST anti-vacuous test quality verifier (Gate 16) interface | chg-099-ast-anti-vacuous-test-gate |
| **0.1.0** | 2026-12-30 | agent-system-architect | Map UC-098 / FR-098-001 / SEC-REQ-098-01 / PRIV-REQ-098-01 architecture verification coverage and code-graph boundary fitness interface | chg-098-architecture-verification-coverage |
| **0.1.0** | 2026-12-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-091-operational-manuals-and-site | chg-091-operational-manuals-and-site |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-085-sdd-graph-mcp-migrate-agents | chg-085-sdd-graph-mcp-migrate-agents |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-084-gherkin-sb-lc-compiler | chg-084-gherkin-sb-lc-compiler |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-083-pdac-v03-core | chg-083-pdac-v03-core |
