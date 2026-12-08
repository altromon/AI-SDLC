---
id: DSG-CHG-083-PDAC-V03-CORE
type: spec-design
change-id: CHG-083-PDAC-V03-CORE
title: "Technical Design: PDaC v0.3 Deterministic Core, Closed Schemas, Bilingualism, and QR-Aligned Security/Privacy"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-083-PDAC-V03-CORE"
architecture-component: "CMP-083-PDAC-V03-ENGINE"
architecture-components:
  - "CMP-083-PDAC-V03-ENGINE"
  - "CMP-053-MIGRATE-ENGINE"
  - "CMP-CLI"
  - "CMP-MCP-SERVER"
enclave: "SEC-ENC-DMZ"
status: draft
author: "agent-system-architect"
date: "2026-12-01"
contracts:
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "PdacDigestContract"
    methods:
      - "contentDigestBytes"
      - "contentDigest"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "PdacDiagnosticsContract"
    methods:
      - "toJsonPointer"
      - "compareCodePoints"
      - "compareDiagnostics"
      - "blockingDiagnostics"
      - "mergeDiagnosticReports"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "PdacSafeYamlContract"
    methods:
      - "scanSafeYamlPreLexer"
      - "parseSafeYamlDocument"
      - "splitMarkdownDocument"
      - "stripCodeFencesAndHtmlComments"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "PdacValidationEngineContract"
    methods:
      - "validateDocumentSections"
      - "validateStructuredBehaviourLanguage"
      - "validatePdacModel"
      - "validatePdacPolicies"
      - "evaluatePdacV5Ratchet"
      - "recitePdacCitations"
  - component: "CMP-053-MIGRATE-ENGINE"
    interface: "PdacV5ArtifactMigrationContract"
    methods:
      - "migratePdacV5Artifacts"
  - component: "CMP-CLI"
    interface: "PdacCliCommandsContract"
    methods:
      - "runPdacRecite"
  - component: "CMP-MCP-SERVER"
    interface: "PdacMcpParityContract"
    methods:
      - "registerSddCheckFixTool"
      - "registerVerifyPdacTool"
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
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:665e5d561afd1cf46a40f6d4dee1157d50c0fd3cbc6c3a563d4857863ebefc89
  - id: CMP-053-MIGRATE-ENGINE
    digest: sha256:470dbbf5f7faa3d735f9eb5f4bf2ffc362daf56a7052bd792ffb7ade35c58d37
  - id: CMP-CLI
    digest: sha256:f729554cf4c1ec0e604ac3c9404e1e468d2a0cc89d702be6fb3944e222a56d63
  - id: CMP-MCP-SERVER
    digest: sha256:7fad8fef4279bdaee009b41528cb4b3a003529962f6e4e91f932ed13c3c9ab1d
  - id: ADR-083-PDAC-V03-DETERMINISTIC-CORE
    digest: sha256:e94f644807cfad4c1f20d6089323b0aea84780fad51cc0cd7907d619d2ca1daa
---

# Technical Design: CHG-083-PDAC-V03-CORE

## 1. Hexagonal Architecture Mapping, Zero Trust Enclave & AST Quality Decomposition
Per `ADR-083-PDAC-V03-DETERMINISTIC-CORE`, `CHG-083` spans four components (`CMP-083-PDAC-V03-ENGINE`, `CMP-053-MIGRATE-ENGINE`, `CMP-CLI`, `CMP-MCP-SERVER`) in enclave `SEC-ENC-DMZ` following **Hexagonal Architecture (Ports & Adapters)** and **Simplicity First (YAGNI)** — using pure standalone TypeScript functions in the Domain Core and DRY reuse of existing migration adapters rather than speculative single-use wrappers, with every function strictly within `quality-policy.yaml` (**Cyclomatic Complexity $\le 10$**, **Cognitive Complexity $\le 15$**, **Maintainability Index $\ge 50$**, **Function Length $\le 40$ lines**):

| Layer / Component | Module Path | Single Responsibility (AST Budget: $\le 40$ lines/fn, Cyclomatic $\le 10$) |
| :--- | :--- | :--- |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/digest.ts` | Pure RFC 0038 raw-LF byte SHA-256 (`contentDigestBytes`, `contentDigest`) in lossless `latin1` byte space. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/diagnostics.ts` | `Diagnostic` DTOs, RFC 6901 `toJsonPointer` (no scalar echo), `compareCodePoints`, `compareDiagnostics`, `blockingDiagnostics`, `mergeDiagnosticReports`. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/yaml-frontmatter.ts` | `scanSafeYamlPreLexer` (scalar/comment-aware pre-lexer blocking structural `&anchor`, `*alias`, `!tag`, unquoted `<<:` before `yaml.load`), `parseSafeYamlDocument` (`<= 256 KiB`, `yaml.JSON_SCHEMA`, duplicate-key & `__proto__`/`constructor`/`prototype` rejection -> `PRODUCT001`), `splitMarkdownDocument`, `stripCodeFencesAndHtmlComments`; shared across `schemas.ts`, `pdac-graph.ts`, `traceability.ts`, `duplicates.ts`, `testing-coverage.ts`, and `progressive-friction.ts`. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/bilingual-sections.ts` | Strips code fences & HTML comments (`stripCodeFencesAndHtmlComments`), validates closed `en`/`es` required `##` subsequence order allowing non-conflicting optional trailing sections (`PRODUCT009`) while prohibiting mixed `en`/`es` headings (`AISDLC001`), plus `SB-*` Spanish keyword check (`validateStructuredBehaviourLanguage`). |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/schema-registry.ts`, `verifiers/schemas.ts` & `schemas/sdd/tasks.schema.json` | `Ajv2020({ allowUnionTypes: true })` pre-registering `common.schema.json` URN + 11 closed `v1alpha2` product schemas + 4 auxiliary schemas + `QR`-aligned `SEC-REQ`/`PRIV-REQ` schemas; maps `'task-plan'` to `tasks.schema.json` (`^TSK-[0-9]{3,}(-[A-Z0-9]+)*$`); removes `String(err.data)` scalar interpolation from `KEYWORD_FORMATTERS` (`PRIV-REQ-083-01`); regenerates `init/starter-schemas.ts`. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-baseline.ts` | Pure baseline, reference (`RELATIONSHIP_SPECS_V2`), lifecycle (`PRODUCT003`–`008`, `010`–`014`), and model-quality warning (`PRODUCT101`, `103`–`107`, `111`–`113`) validators. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-changes-config.ts` | Pure Product Change overlay/impact (`PRODUCT020`–`029`, `033`–`034`, `108` after fence/comment stripping) and config/managed-file (`PRODUCT050`–`052`) validators. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-citations-evidence.ts` | Pure citation digest, consumer scope (`pdac-scope`), sidecar, embedded projection (`<!-- pdac:cite ... -->` scanned over raw LF lines prior to HTML-comment stripping), and verification-evidence (`PRODUCT042`, `060`–`067`, `080`–`081`) validators. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-aisdlc-policy.ts` | Pure AI-SDLC v5 semantic validators after fence/comment stripping: `AISDLC002` 4-role `LC-*` topology with 1-to-1 single-polarity `[<STATE-ID> -> NOMINAL \| FAIL]` on `terminal: true` states only, `AISDLC003` reverse-BFS deadlock check, `AISDLC004` `[PRE-k]`/`[FAIL-j -> PRE-k \| BR-*]` and `[COVERS: NOMINAL \| FAIL-j]` under `## Intent`/`## Intención` 1:1 `SB-*` coverage, `AISDLC008` `scenario-ref` + `SEC-REQ`/`PRIV-REQ` = `QR` parity. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/v5-ratchet.ts` & `verifiers/progressive-friction.ts` | `evaluatePdacV5Ratchet` enforcing closed schema + immutable compiled `ReadonlySet<string>` (`48` root `UC-*` / `79` root reqs; `1` example `UC-*` / `3` example reqs; zero `*-083-*`) + Git-base monotonic subset check ($E_{\text{curr}} \subseteq E_{\text{base}}$); registers `pdac-v5-ratchet.json` in Gate 10 `PROTECTED_BYPASS_PATTERNS`. |
| **Downstream Gate Adapters (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/verifiers/{pdac-graph,bdd-runner,gherkin,testing-coverage,traceability,duplicates}.ts` | `pdac-graph.ts`: ancestor-jailed scan + `recitePdacCitations` (symbolic-ref guard rejecting `main`/`master`/`release/*`/detached `HEAD`, zero `branchOverride`). `bdd-runner.ts`: raw-LF `computeLfSha256`. `gherkin.ts`: indent-aware top-level `id:` parsing (fixing nested `verification[].id` clobber) + deterministic `SB-*` `.feature` sync. `testing-coverage.ts`: deletes `*_KEYWORDS` and untagged `isOutline`/`!isInvalid && !isBoundary` fallbacks, supports `functional-requirement`/`quality-requirement`/`constraint` & `scenario-ref`. `traceability.ts`: reads `derived-from`/`applies-to` & `scenario-ref`. `duplicates.ts`: includes `PRIV-REQ-`, `functional-requirement`, `quality-requirement`, and unnumbered `## Requirement`/`## Requisito` extraction. |
| **Migration & SDD Promotion (`CMP-053-MIGRATE-ENGINE`)** | `packages/core/src/migrate/{pdac-v5-artifact-migrator,fs-jail,backup-manager,transaction-manager,service}.ts` & `adapters/sdd/integration.ts` | Reuses `FileSystemJailAdapter` & `TimestampedBackupManagerAdapter` (DRY), extends `fs-jail.ts` with all-ancestor `realpathSync` walk + post-`realpathSync` `.git/` denylist + governed PDaC dirs, performs two-step `git mv` / index-synced `<id.toLowerCase()>.md` renames with case-restoring NTFS rollback, and makes `integration.ts` `v1alpha2`-safe (never injecting `version` or `## Historial de Revisiones` onto closed `v1alpha2` files). |
| **Driving CLI Adapter (`CMP-CLI`)** | `packages/cli/src/commands/{pdac,check,migrate}.ts` & `packages/cli/src/index.ts` | Registers `aisdlc pdac recite [target]`, removes `syncPdacDigests` from `aisdlc check --fix`, and wires PDaC v5 artifact migration into `aisdlc migrate`. |
| **Driving MCP Adapter (`CMP-MCP-SERVER`)** | `packages/mcp/src/tools/{lifecycle,verification}.ts` | Removes `syncPdacDigests` from `sdd_check_fix` (`registerSddCheckFixTool`) and removes unguarded `autoSync` from `verify_pdac` (`registerVerifyPdacTool`) for strict CLI/MCP anti-silent-recite parity. |

### 1.1 Component & Sequence Diagrams (Mermaid)

```mermaid
flowchart LR
    subgraph CLI["CMP-CLI (@aisdlc/cli)"]
        CMD_VERIFY["aisdlc verify pdac | schemas | all"]
        CMD_RECITE["aisdlc pdac recite [target]"]
        CMD_CHECK["aisdlc check --fix (0 silent recite)"]
        CMD_MIGRATE["aisdlc migrate"]
    end

    subgraph MCP["CMP-MCP-SERVER (@aisdlc/mcp)"]
        MCP_CHECK["sdd_check_fix (0 silent recite)"]
        MCP_PDAC["verify_pdac (read-only, 0 autoSync)"]
    end

    subgraph CORE["CMP-083-PDAC-V03-ENGINE (@aisdlc/core)"]
        ORCH["pdac-graph.ts + downstream verifiers"]
        RECITE_SVC["recitePdacCitations (Symbolic-Ref Guard + Ancestor Jail)"]
        DIGEST_MOD["pdac/digest.ts (RFC 0038 raw-LF bytes)"]
        YAML_MOD["pdac/yaml-frontmatter.ts (Scalar/Comment Pre-Lexer + JSON_SCHEMA)"]
        REG_MOD["pdac/schema-registry.ts & schemas.ts (v1alpha2 + QR + task-plan)"]
        VAL_MOD["pdac/validators-*.ts (50 PRODUCT* + 5 AISDLC*)"]
        RATCHET_MOD["pdac/v5-ratchet.ts (Immutable ReadonlySet + Git-Base Subset)"]
    end

    subgraph MIG["CMP-053-MIGRATE-ENGINE (@aisdlc/core/migrate & sdd)"]
        V5_MIG["pdac-v5-artifact-migrator.ts + v1alpha2 integration.ts"]
        FS_JAIL["fs-jail.ts (Ancestor realpath + .git/ denylist) + backup-manager.ts"]
    end

    CMD_VERIFY --> ORCH
    MCP_PDAC --> ORCH
    CMD_RECITE --> RECITE_SVC
    CMD_CHECK --> REG_MOD
    MCP_CHECK --> REG_MOD
    CMD_MIGRATE --> V5_MIG
    V5_MIG --> FS_JAIL
    ORCH --> DIGEST_MOD
    ORCH --> YAML_MOD
    ORCH --> REG_MOD
    ORCH --> VAL_MOD
    ORCH --> RATCHET_MOD
    RECITE_SVC --> DIGEST_MOD
    RECITE_SVC --> FS_JAIL
```

```mermaid
sequenceDiagram
    actor Op as ACT-HUMAN-ENGINEER / ACT-AI-AGENT
    participant CLI as CMP-CLI / CMP-MCP-SERVER
    participant Mig as CMP-053-MIGRATE-ENGINE
    participant Eng as CMP-083-PDAC-V03-ENGINE

    Op->>CLI: aisdlc check --fix OR MCP sdd_check_fix / verify_pdac
    CLI->>Eng: extractGherkinFeatures() + verifyPdacGraph() (NO syncPdacDigests!)
    CLI-->>Op: Stale citation (PRODUCT061) remains visible

    Op->>CLI: aisdlc pdac recite [target]
    CLI->>Eng: recitePdacCitations({ rootDir, targetPath, dryRun })
    Eng->>Eng: git symbolic-ref HEAD (rejects main/master/release/* & detached HEAD)
    Eng->>Eng: All-ancestor realpathSync jail + .git/ denylist
    Eng->>Eng: contentDigestBytes(rawBuffer) -> sha256:<64-hex> (RFC 0038)
    Eng-->>CLI: PdacReciteResult (repoRoot-relative POSIX paths only)

    Op->>CLI: aisdlc migrate (root & -r examples/sentinel-core)
    CLI->>Mig: migratePdacV5Artifacts() (.gitignore .backup/ + 2-step git mv lowercase rename)
    Mig-->>CLI: MigrationResult (138 root + 8 example artifacts, relative manifest.json)

    Op->>CLI: aisdlc verify all & pnpm run verify:example
    CLI->>Eng: validatePdacModel() + validatePdacPolicies() + evaluatePdacV5Ratchet()
    Eng-->>CLI: 0 blocking errors (50 PRODUCT* + 5 AISDLC*, code-point sorted)
```

---

## 2. Shared TypeScript Contracts, Closed Bilingual Table & Validator Catalog

### 2.1 Shared TypeScript DTOs (`@aisdlc/core` $\leftrightarrow$ `@aisdlc/cli` / `@aisdlc/mcp`)

```typescript
export type DiagnosticSeverity = 'error' | 'warning';

export interface Diagnostic {
  severity: DiagnosticSeverity;
  code: string;
  message: string;
  /** repoRoot-relative POSIX path (never absolute host path — PRIV-REQ-083-01). */
  file: string;
  artifact?: string;
  change?: string;
  /** RFC 6901 JSON Pointer for schema/field defects or section heading name. */
  field?: string;
  target?: string;
  line?: number;
  entry?: number;
}

/** Zero branchOverride backdoor (SEC-REQ-083-02): resolves active symbolic Git ref directly. */
export interface PdacReciteOptions {
  rootDir?: string;
  targetPath?: string;
  dryRun?: boolean;
}

export interface PdacRecitePinUpdate {
  file: string;
  targetId: string;
  previousDigest: string;
  newDigest: string;
}

export interface PdacReciteResult {
  success: boolean;
  exitCode: 0 | 1 | 2;
  dryRun: boolean;
  updatedFiles: string[];
  updates: PdacRecitePinUpdate[];
  error?: string;
}

export interface PdacV5Ratchet {
  schemaVersion: '1.0';
  description?: string;
  frozenBaselineCounts: {
    AISDLC004: number; // Root <= 48 legacy UC-*; examples/sentinel-core <= 1 legacy UC-*
    AISDLC008: number; // Root <= 79 legacy reqs; examples/sentinel-core <= 3 legacy reqs
  };
  exemptions: {
    AISDLC004: string[];
    AISDLC008: string[];
  };
}

export interface PdacRatchetEvaluation {
  valid: boolean;
  suppressedDiagnostics: Diagnostic[];
  activeDiagnostics: Diagnostic[];
  ratchetViolations: Diagnostic[];
}
```

### 2.2 Closed Bilingual (`en` | `es`) Required `##` Headings Contract (`PRODUCT009` & `AISDLC001`)

After stripping fenced code blocks (```` ``` ```` and `~~~`) and HTML comments (`<!-- ... -->`) via `stripCodeFencesAndHtmlComments`:
1. **`PRODUCT009` (Subsequence Order Parity with Upstream `body-sections.ts`)**: Every Markdown specification of the 14 governed kinds MUST contain all required `##` sections for its kind in exact relative order (non-conflicting optional trailing or auxiliary `##` sections do not violate `PRODUCT009`, matching upstream `prodshape` `body-sections.ts`).
2. **`AISDLC001` (Homogeneous Language Contract)**: Every document MUST author its `##` headings homogeneously in **either** pure `en` **or** pure `es` (mixing `en` and `es` headings in one document, or leading `SB-*` `given`/`when`/`then` clauses with `DADO`/`CUANDO`/`ENTONCES`/`Y`/`PERO` in any case, emits `AISDLC001`):

| Artifact `type` | English (`en`) Required `##` Headings (Exact Order) | Spanish (`es`) Required `##` Headings (Exact Order) |
| :--- | :--- | :--- |
| `actor` | `Purpose`, `Goals`, `Responsibilities`, `Boundaries` | `Propósito`, `Objetivos`, `Responsabilidades`, `Límites` |
| `journey` | `Intended Outcome`, `Entry Conditions`, `Journey Narrative`, `Variants and Branches`, `Completion Conditions` | `Resultado Esperado`, `Condiciones de Entrada`, `Narrativa del Recorrido`, `Variantes y Ramificaciones`, `Condiciones de Finalización` |
| `use-case` | `Goal`, `Trigger`, `Preconditions`, `Main Flow`, `Alternative Flows`, `Failure Conditions`, `Postconditions` | `Objetivo`, `Disparador`, `Precondiciones`, `Flujo Principal`, `Flujos Alternativos`, `Condiciones de Fallo`, `Postcondiciones` |
| `business-rule` | `Rule`, `Rationale`, `Examples`, `Exceptions` | `Regla`, `Justificación`, `Ejemplos`, `Excepciones` |
| `domain-term` | `Definition`, `Distinguish From`, `Usage` | `Definición`, `Distinguir De`, `Uso` |
| `bounded-context` | `Responsibility`, `Language`, `Boundaries`, `External Relationships` | `Responsabilidad`, `Lenguaje`, `Límites`, `Relaciones Externas` |
| `functional-requirement` | `Requirement`, `Rationale` | `Requisito`, `Justificación` |
| `quality-requirement` / `security-requirement` / `privacy-requirement` | `Requirement`, `Measurement` | `Requisito`, `Medición` |
| `constraint` | `Constraint`, `Rationale`, `Consequences` | `Restricción`, `Justificación`, `Consecuencias` |
| `structured-behaviour` | `Intent`, `Boundaries` | `Intención`, `Límites` |
| `domain-lifecycle` | `Purpose`, `Invariants`, `State Semantics`, `Transition Semantics`, `Boundaries` | `Propósito`, `Invariantes`, `Semántica de Estados`, `Semántica de Transiciones`, `Límites` |
| `product-change` | `Problem`, `Intended Product Outcome`, `Rationale`, `Affected Product Areas`, `Open Questions`, `Product Acceptance`, `Out of Scope` | `Problema`, `Resultado de Producto Esperado`, `Justificación`, `Áreas de Producto Afectadas`, `Preguntas Abiertas`, `Aceptación de Producto`, `Fuera de Alcance` |

### 2.3 Complete Validator Catalog (50 Non-OpenSpec `PRODUCT*` Validators + 5 `AISDLC*` Policies)

Every single one of the **50 non-OpenSpec `PRODUCT*` validators (`PRODUCT001`–`113` excluding OpenSpec-only `PRODUCT068` and `PRODUCT069`)** and **5 `AISDLC*` policy validators** MUST have at least 1 dedicated RED $\rightarrow$ GREEN unit test in `tests/unit/pdac/`:

1. **Baseline, Graph & Lifecycle Errors (`14` codes — `severity: 'error'`)**:
   - `PRODUCT001` (invalid/unparseable YAML or pre-lexer/parser rejection of `&`, `*`, `<<:`, `!`/`!!`, duplicate keys, `__proto__`/`constructor`/`prototype`, `> 256 KiB`), `PRODUCT002` (closed JSON Schema violation with RFC 6901 `field`, 0 scalar echo), `PRODUCT003` (unknown `type` in `product/`), `PRODUCT004` (`id` prefix mismatch), `PRODUCT005` (duplicate artifact `id` or duplicate `verification[].id`), `PRODUCT006` (unknown reference target `id`), `PRODUCT007` (disallowed target `type` per `RELATIONSHIP_SPECS_V2`), `PRODUCT008` (`active` references `retired`), `PRODUCT009` (missing/out-of-order required `##` section after fence/comment stripping), `PRODUCT010` (duplicate local `LC` state or transition `id`), `PRODUCT011` (`LC` transition references unknown local state), `PRODUCT012` (`LC` initial state count `!== 1`), `PRODUCT013` (`LC` terminal state used as `from`), `PRODUCT014` (`SB` `covers-transition.transition` unknown in target `LC`).
2. **Product Change Overlay, Impact & Config Codes (`15` codes)**:
   - Errors (`14`): `PRODUCT020` (addition exists in baseline), `PRODUCT021` (modify target missing), `PRODUCT022` (remove target missing), `PRODUCT023` (overlay duplicate ID), `PRODUCT024` (removal leaves dangling active reference), `PRODUCT025` (concurrent live changes overlap on modify/remove), `PRODUCT026` (proposed file $\leftrightarrow$ `operations` mismatch), `PRODUCT027` (`base-revision` incompatible at apply), `PRODUCT028` (apply attempted when `status !== 'approved'`), `PRODUCT033` (invalid/stale unaffected-impact acknowledgement), `PRODUCT034` (unaccounted model impact blocks apply), `PRODUCT050` (invalid PDaC config with RFC 6901 `field`, 0 scalar echo), `PRODUCT051` (managed integration file modified by hand), `PRODUCT052` (expected managed/generated file missing).
   - Warning (`1`): `PRODUCT029` (direct model impact unaccounted during change validation).
3. **Citations, Consumer Scope & Verification Evidence Codes (`11` codes)**:
   - Errors (`10`): `PRODUCT042` (invalid/malformed citation digest `^sha256:[0-9a-f]{64}$`), `PRODUCT060` (unresolved citation target `id`), `PRODUCT062` (tampered embedded projection), `PRODUCT063` (citation anchor not found in target), `PRODUCT064` (unclassified SDD consumer document missing `pdac-scope`), `PRODUCT065` (`pdac-scope: cited` with 0 citations), `PRODUCT066` (invalid `pdac-scope: none` with empty reason or conflicting citations), `PRODUCT067` (malformed citation carrier / dual carrier / orphan sidecar), `PRODUCT080` (malformed or schema-invalid `verification-evidence`), `PRODUCT081` (duplicate external test ID or disallowed evidence target kind).
   - Stale Citation (`1`): `PRODUCT061` (`warning` in raw PDaC report; **blocking** under AI-SDLC `verify pdac` / `verify all`).
4. **Model Quality, Change & Lifecycle Warnings (`10` codes — `severity: 'warning'`)**:
   - `PRODUCT101` (filename `!== <id.toLowerCase()>.md`), `PRODUCT103` (requirement unreachable from any `ACT-*`; product-wide `CON-*` reachable by definition), `PRODUCT104` (`active` references `deprecated`), `PRODUCT105` (`BR-*` with 0 consumers), `PRODUCT106` (`TERM-*` with 0 `uses-terms` consumers), `PRODUCT107` (`BC-*` with 0 owned domain language), `PRODUCT108` (`approved` Product Change with list item under `## Open Questions` / `## Preguntas Abiertas` after fence/comment stripping), `PRODUCT111` (`draft` artifact with `provenance.confidence === 'low'`), `PRODUCT112` (unreachable non-initial state in `active` `LC-*`), `PRODUCT113` (transition in `active` `LC-*` lacking `active` `SB-*` coverage).
5. **AI-SDLC v5 Semantic Policy Codes (`5` codes — `severity: 'error'`)**:
   - `AISDLC001` (mixed `en`/`es` `##` headings or Spanish leading keyword on `SB-*` clauses), `AISDLC002` (`LC-*` violating 1 initial + `>= 1` intermediate + strict 1-to-1 single-polarity `[<STATE-ID> -> NOMINAL | FAIL]` on `terminal: true` states only, `>= 1` `NOMINAL`, `>= 1` `FAIL`, `0` unclassified terminals), `AISDLC003` (`LC-*` non-terminal state without outgoing transition or without reverse-BFS path to a `terminal: true` state), `AISDLC004` (non-ratcheted `UC-*` missing unique `[PRE-k]`, valid unique `[FAIL-j -> PRE-k | BR-*]`, or strict 1:1 non-retired `SB-*` `[COVERS: NOMINAL]` and `[COVERS: FAIL-j]` markers under `## Intent` / `## Intención`), `AISDLC008` (non-ratcheted `FR-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*` missing `verification[].scenario-ref` or violating `SEC-REQ`/`PRIV-REQ` = `QR` schema/section/citation parity).

---

## 3. Error Handling, Security & Privacy Mitigation Protocols
- **Scalar/Comment-Aware Pre-Lexer & Single YAML Parser (`SEC-REQ-083-01`)**: `scanSafeYamlPreLexer` runs after the `<= 256 KiB` byte check and **before** `yaml.load(..., { schema: yaml.JSON_SCHEMA })`, tracking `'...'` single-quoted scalars, `"..."` double-quoted scalars, `|`/`>` block scalars, and `#` line comments so structural `&anchor`, `*alias`, `!tag`/`!!tag`, and unquoted `<<:` merge keys are rejected with `PRODUCT001` before any expansion occurs while literal `&`, `*`, `!` inside strings/comments remain valid. Duplicate keys at any nesting depth and `__proto__`/`constructor`/`prototype` keys are rejected before returning a prototype-safe record, shared across `schemas.ts`, `pdac-graph.ts`, `traceability.ts`, `duplicates.ts`, `testing-coverage.ts`, and `progressive-friction.ts`.
- **CLI + MCP Anti-Drift Parity & Detached-HEAD Fail-Closed (`SEC-REQ-083-02`)**: `runAutoFix` (`check.ts`), `registerSddCheckFixTool` (`lifecycle.ts`), and `registerVerifyPdacTool` (`verification.ts`, with `autoSync` removed) never rewrite citation pins; `recitePdacCitations` resolves `git symbolic-ref --quiet --short HEAD` directly (zero `branchOverride`) and fails closed (`exit 1`, `0` disk writes) on `main`, `master`, `release/*`, or detached/unknown `HEAD` whenever `!dryRun`.
- **All-Ancestor `realpathSync` Jail, `.git/` Denylist, Git-Index Case-Safe Rename & Immutable Ratchet (`SEC-REQ-083-03`)**:
  - `FileSystemJailAdapter` (`fs-jail.ts`, reusing `isSafeWithinRoot` and `TimestampedBackupManagerAdapter` DRY) walks and `fs.realpathSync`-resolves **all existing ancestor directories** down to the leaf, enforces an explicit post-`realpathSync` `.git/` denylist, validates `id` against `^[A-Z0-9]+(-[A-Z0-9]+)*$`, executes lowercase `<id.toLowerCase()>.md` renames via two-step `git mv` (or two-step `fs.renameSync` outside Git worktrees) so Windows `core.ignorecase=true` Git indexes update cleanly, and unlinks lowercase targets while restoring original casing on NTFS rollback.
  - `evaluatePdacV5Ratchet` validates `pdac-v5-ratchet.json` against an immutable compiled `ReadonlySet<string>` (`48` root legacy `UC-*` / `79` root legacy reqs; `1` `examples/sentinel-core/` `UC-*` / `3` example reqs; zero `*-083-*` IDs) PLUS Git-base monotonic subset verification ($E_{\text{curr}} \subseteq E_{\text{base}}$), and `pdac-v5-ratchet.json` is protected in `PROTECTED_BYPASS_PATTERNS` (`progressive-friction.ts`).
- **Data Minimization (`PRIV-REQ-083-01`)**: All `Diagnostic.file`, `PdacReciteResult`, `MigrationResult`, and `.backup/migration-*/manifest.json` outputs emit only `repoRoot`-relative POSIX paths; `KEYWORD_FORMATTERS` in `verifiers/schemas.ts` and `pdac/schema-registry.ts` never interpolate raw `err.data` scalar values; and `.gitignore` is verified to include `.backup/` before backup directory creation.

## 4. License Policy Compliance (`license-policy.yaml`)
Zero new external dependencies are added; all existing packages (`ajv`, `ajv-formats`, `js-yaml`, `commander`, `picocolors`, `zod`) are permissive (`MIT` / `ISC`) under `license-policy.yaml`.
