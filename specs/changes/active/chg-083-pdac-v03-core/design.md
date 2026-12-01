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
      - "parseSafeYamlDocument"
      - "splitMarkdownDocument"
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
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:eb3fead61e46af388326a406bf877e91923c7eb0c5e5d9d4ea06b279a6cdeb66
  - id: CMP-053-MIGRATE-ENGINE
    digest: sha256:39269d73684863dff2f29beb1a72a0e84b6240c4f59c345ead7342f64572af78
  - id: CMP-CLI
    digest: sha256:8dc7d58394a3e413a15f06b2eaa6517964e41c351171bd68e6fa405c3fe538a7
  - id: ADR-083-PDAC-V03-DETERMINISTIC-CORE
    digest: sha256:a0dc574bbb3a9f6fa23b4519007d35eaf855b14d818e8f0c2213b6efe9089252
---

# Technical Design: CHG-083-PDAC-V03-CORE

## 1. Hexagonal Architecture Mapping, Zero Trust Enclave & AST Quality Decomposition
Per `ADR-083-PDAC-V03-DETERMINISTIC-CORE`, `CHG-083` spans three components in enclave `SEC-ENC-DMZ` following **Hexagonal Architecture (Ports & Adapters)** and **Simplicity First (YAGNI)** — using pure standalone TypeScript functions in the Domain Core rather than speculative single-use abstract classes or factories, and decomposing every module to strictly satisfy `quality-policy.yaml` (**Cyclomatic Complexity $\le 10$**, **Cognitive Complexity $\le 15$**, **Maintainability Index $\ge 50$**, **Function Length $\le 40$ lines**):

| Layer / Component | Module Path | Single Responsibility (AST Budget: $\le 40$ lines/fn, Cyclomatic $\le 10$) |
| :--- | :--- | :--- |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/digest.ts` | Pure RFC 0038 raw-LF byte SHA-256 (`contentDigestBytes`, `contentDigest`) in lossless `latin1` byte space. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/diagnostics.ts` | `Diagnostic` DTOs, RFC 6901 `toJsonPointer` (no scalar echo), `compareCodePoints`, `compareDiagnostics`, `blockingDiagnostics`, `mergeDiagnosticReports`. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/yaml-frontmatter.ts` | Fail-closed `parseSafeYamlDocument` & `splitMarkdownDocument` (`<= 256 KiB`, rejects `&`, `*`, `<<`, `!`/`!!`, duplicate keys, `__proto__`/`constructor`/`prototype` -> `PRODUCT001`). |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/bilingual-sections.ts` | Closed `en`/`es` `##` headings table (`validateDocumentSections` -> `PRODUCT009`, `AISDLC001`) + `SB-*` Spanish keyword check (`validateStructuredBehaviourLanguage`). |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/schema-registry.ts` & `verifiers/schemas.ts` | `Ajv2020({ allowUnionTypes: true })` pre-registering `common.schema.json` URN + 11 closed `v1alpha2` product schemas + 4 auxiliary schemas + `QR`-aligned `SEC-REQ`/`PRIV-REQ` schemas; regenerate `init/starter-schemas.ts`. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-baseline.ts` | Pure baseline, reference (`RELATIONSHIP_SPECS_V2`), lifecycle (`PRODUCT003`–`008`, `010`–`014`), and model-quality warning (`PRODUCT101`, `103`–`107`, `111`–`113`) validators. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-changes-config.ts` | Pure Product Change overlay/impact (`PRODUCT020`–`029`, `033`–`034`, `108`) and config/managed-file (`PRODUCT050`–`052`) validators. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-citations-evidence.ts` | Pure citation digest, consumer scope (`pdac-scope`), sidecar, embedded projection, and verification-evidence (`PRODUCT042`, `060`–`067`, `080`–`081`) validators. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-aisdlc-policy.ts` | Pure AI-SDLC v5 semantic validators (`AISDLC002` 4-role `LC-*` polarity tags, `AISDLC003` reverse-BFS deadlock check, `AISDLC004` `[PRE-k]`/`[FAIL-j]` 1:1 `SB-*` coverage, `AISDLC008` `scenario-ref` + `SEC-REQ`/`PRIV-REQ` = `QR` parity). |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/v5-ratchet.ts` | `evaluatePdacV5Ratchet` enforcing closed schema + frozen pre-`CHG-083` ceiling (`<= 49` `UC-*` on `AISDLC004`, `<= 82` reqs on `AISDLC008`). |
| **Application / Driven Adapters (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/verifiers/{pdac-graph,bdd-runner,testing-coverage}.ts` | Jailed `realpathSync(repoRoot)` workspace scan, POSIX-relative path normalization, `recitePdacCitations` with protected-branch guard, raw-LF `computeLfSha256` in `bdd-runner.ts`, and deletion of `*_KEYWORDS` in `testing-coverage.ts`. |
| **Migration Subsystem (`CMP-053-MIGRATE-ENGINE`)** | `packages/core/src/migrate/pdac-v5-artifact-migrator.ts` | `migratePdacV5Artifacts`: jailed two-step case-safe `<id.toLowerCase()>.md` rename, v4 -> `v1alpha2`/`QR` frontmatter & `##` heading transformation, gitignored `.backup/` relative-only `manifest.json`. |
| **Driving CLI Adapter (`CMP-CLI`)** | `packages/cli/src/commands/{pdac,check,migrate}.ts` & `packages/cli/src/index.ts` | Registers `aisdlc pdac recite [target]`, removes `syncPdacDigests` from `aisdlc check --fix`, and wires PDaC v5 artifact migration into `aisdlc migrate`. |

### 1.1 Component & Sequence Diagrams (Mermaid)

```mermaid
flowchart LR
    subgraph CLI["CMP-CLI (@aisdlc/cli)"]
        CMD_VERIFY["aisdlc verify pdac | schemas | all"]
        CMD_RECITE["aisdlc pdac recite [target]"]
        CMD_CHECK["aisdlc check --fix"]
        CMD_MIGRATE["aisdlc migrate"]
    end

    subgraph CORE["CMP-083-PDAC-V03-ENGINE (@aisdlc/core)"]
        ORCH["pdac-graph.ts (validatePdacModel + validatePdacPolicies)"]
        RECITE_SVC["recitePdacCitations (Branch Guard + FS Jail)"]
        DIGEST_MOD["pdac/digest.ts (RFC 0038 raw-LF bytes)"]
        YAML_MOD["pdac/yaml-frontmatter.ts (Safe YAML AST)"]
        REG_MOD["pdac/schema-registry.ts (Ajv2020 v1alpha2 + QR)"]
        VAL_MOD["pdac/validators-*.ts (50 PRODUCT* + 5 AISDLC*)"]
        RATCHET_MOD["pdac/v5-ratchet.ts (Shrink-Only Ceiling)"]
    end

    subgraph MIG["CMP-053-MIGRATE-ENGINE (@aisdlc/core/migrate)"]
        V5_MIG["pdac-v5-artifact-migrator.ts"]
        FS_JAIL["fs-jail.ts + backup-manager.ts"]
    end

    CMD_VERIFY --> ORCH
    CMD_RECITE --> RECITE_SVC
    CMD_CHECK --> REG_MOD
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
    participant CLI as CMP-CLI (aisdlc)
    participant Mig as CMP-053-MIGRATE-ENGINE
    participant Eng as CMP-083-PDAC-V03-ENGINE

    Op->>CLI: aisdlc check --fix (after upstream UC edit)
    CLI->>Eng: extractGherkinFeatures() (NO syncPdacDigests!)
    CLI-->>Op: Stale citation (PRODUCT061) remains visible

    Op->>CLI: aisdlc pdac recite [target]
    CLI->>Eng: recitePdacCitations({ rootDir, targetPath, dryRun })
    Eng->>Eng: Verify non-protected branch & realpathSync(repoRoot) confinement
    Eng->>Eng: contentDigestBytes(rawBuffer) -> sha256:<64-hex> (RFC 0038)
    Eng-->>CLI: PdacReciteResult (repoRoot-relative POSIX paths only)

    Op->>CLI: aisdlc migrate
    CLI->>Mig: migratePdacV5Artifacts() (.gitignore .backup/ + 2-step lowercase rename)
    Mig-->>CLI: MigrationResult (relative manifest.json, 0 scalar PII)

    Op->>CLI: aisdlc verify all
    CLI->>Eng: validatePdacModel() + validatePdacPolicies() + evaluatePdacV5Ratchet()
    Eng-->>CLI: 0 blocking errors (Unicode code-point sorted Diagnostics)
```

---

## 2. Shared TypeScript Contracts, Closed Bilingual Table & Validator Catalog

### 2.1 Shared TypeScript DTOs (`@aisdlc/core` $\leftrightarrow$ `@aisdlc/cli`)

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

export interface PdacReciteOptions {
  rootDir?: string;
  targetPath?: string;
  dryRun?: boolean;
  branchOverride?: string;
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
    AISDLC004: number; // <= 49 legacy UC-* IDs
    AISDLC008: number; // <= 82 legacy FR-*/QR-*/SEC-REQ-*/PRIV-REQ-* IDs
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

Every Markdown specification of the 14 governed kinds MUST contain all required `##` sections in exact order in **either** pure `en` **or** pure `es` (mixing `en` and `es` required headings in one file, or leading `SB-*` `given`/`when`/`then` clauses with `DADO`/`CUANDO`/`ENTONCES`/`Y`/`PERO`, emits `AISDLC001`):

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
| `domain-lifecycle` | `Purpose`, `Invariants`, `State Semantics`, `Transition Semantics`, `Boundaries` | `Propósito`, `Invariantes`, `Semántica de Estados`, `Semántica de Transiciones`, `Boundaries` -> `Límites` |
| `product-change` | `Problem`, `Intended Product Outcome`, `Rationale`, `Affected Product Areas`, `Open Questions`, `Product Acceptance`, `Out of Scope` | `Problema`, `Resultado de Producto Esperado`, `Justificación`, `Áreas de Producto Afectadas`, `Preguntas Abiertas`, `Aceptación de Producto`, `Fuera de Alcance` |

*(Note: For `domain-lifecycle` in `es`, exact sequence is `Propósito`, `Invariantes`, `Semántica de Estados`, `Semántica de Transiciones`, `Límites`.)*

### 2.3 Complete Validator Catalog (All Non-OpenSpec `PRODUCT001`–`113` + `AISDLC001`–`004, 008`)

Every single code below MUST have at least 1 dedicated RED $\rightarrow$ GREEN unit test in `tests/unit/pdac/` (excluding only external OpenSpec CLI codes `PRODUCT068` and `PRODUCT069`):

1. **Baseline, Graph & Lifecycle Errors (`14` codes — `severity: 'error'`)**:
   - `PRODUCT001` (invalid/unparseable YAML or forbidden `&`, `*`, `<<`, `!`/`!!`, duplicate keys, `__proto__`/`constructor`/`prototype`, `> 256 KiB`), `PRODUCT002` (closed JSON Schema violation with RFC 6901 `field`), `PRODUCT003` (unknown `type` in `product/`), `PRODUCT004` (`id` prefix mismatch), `PRODUCT005` (duplicate artifact `id` or duplicate `verification[].id`), `PRODUCT006` (unknown reference target `id`), `PRODUCT007` (disallowed target `type` per `RELATIONSHIP_SPECS_V2`), `PRODUCT008` (`active` references `retired`), `PRODUCT009` (missing/out-of-order `##` section), `PRODUCT010` (duplicate local `LC` state or transition `id`), `PRODUCT011` (`LC` transition references unknown local state), `PRODUCT012` (`LC` initial state count `!== 1`), `PRODUCT013` (`LC` terminal state used as `from`), `PRODUCT014` (`SB` `covers-transition.transition` unknown in target `LC`).
2. **Product Change Overlay, Impact & Config Codes (`15` codes)**:
   - Errors (`13`): `PRODUCT020` (addition exists in baseline), `PRODUCT021` (modify target missing), `PRODUCT022` (remove target missing), `PRODUCT023` (overlay duplicate ID), `PRODUCT024` (removal leaves dangling active reference), `PRODUCT025` (concurrent live changes overlap on modify/remove), `PRODUCT026` (proposed file $\leftrightarrow$ `operations` mismatch), `PRODUCT027` (`base-revision` incompatible at apply), `PRODUCT028` (apply attempted when `status !== 'approved'`), `PRODUCT033` (invalid/stale unaffected-impact acknowledgement), `PRODUCT034` (unaccounted model impact blocks apply), `PRODUCT050` (invalid PDaC config with RFC 6901 `field`), `PRODUCT051` (managed integration file modified by hand), `PRODUCT052` (expected managed/generated file missing). *(14 error codes + `PRODUCT029` warning = 15 codes)*.
   - Warning (`1`): `PRODUCT029` (direct model impact unaccounted during change validation).
3. **Citations, Consumer Scope & Verification Evidence Codes (`11` codes)**:
   - Errors (`10`): `PRODUCT042` (invalid/malformed citation digest `^sha256:[0-9a-f]{64}$`), `PRODUCT060` (unresolved citation target `id`), `PRODUCT062` (tampered embedded projection), `PRODUCT063` (citation anchor not found in target), `PRODUCT064` (unclassified SDD consumer document missing `pdac-scope`), `PRODUCT065` (`pdac-scope: cited` with 0 citations), `PRODUCT066` (invalid `pdac-scope: none` with empty reason or conflicting citations), `PRODUCT067` (malformed citation carrier / dual carrier / orphan sidecar), `PRODUCT080` (malformed or schema-invalid `verification-evidence`), `PRODUCT081` (duplicate external test ID or disallowed evidence target kind).
   - Stale Citation (`1`): `PRODUCT061` (`warning` in raw PDaC report; **blocking** under AI-SDLC `verify pdac` / `verify all`).
4. **Model Quality & Lifecycle Warnings (`10` codes — `severity: 'warning'`)**:
   - `PRODUCT101` (filename `!== <id.toLowerCase()>.md`), `PRODUCT103` (requirement unreachable from any `ACT-*`; product-wide `CON-*` reachable by definition), `PRODUCT104` (`active` references `deprecated`), `PRODUCT105` (`BR-*` with 0 consumers), `PRODUCT106` (`TERM-*` with 0 `uses-terms` consumers), `PRODUCT107` (`BC-*` with 0 owned domain language), `PRODUCT108` (`approved` Product Change with list item under `## Open Questions` / `## Preguntas Abiertas`), `PRODUCT111` (`draft` artifact with `provenance.confidence === 'low'`), `PRODUCT112` (unreachable non-initial state in `active` `LC-*`), `PRODUCT113` (transition in `active` `LC-*` lacking `active` `SB-*` coverage).
5. **AI-SDLC v5 Semantic Policy Codes (`5` codes — `severity: 'error'`)**:
   - `AISDLC001` (mixed `en`/`es` required `##` headings or Spanish leading keyword on `SB-*` clauses), `AISDLC002` (`LC-*` missing 1 initial, `>= 1` intermediate, `>= 1` `[<STATE-ID> -> NOMINAL]`, `>= 1` `[<STATE-ID> -> FAIL]`, or having unclassified `terminal: true` states), `AISDLC003` (`LC-*` non-terminal state without outgoing transition or without directed path to a `terminal: true` state via reverse BFS), `AISDLC004` (non-ratcheted `UC-*` missing `[PRE-k]`, valid `[FAIL-j -> PRE-k | BR-*]`, or 1:1 `SB-*` coverage), `AISDLC008` (non-ratcheted `FR-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*` missing `verification[].scenario-ref` or violating `SEC-REQ`/`PRIV-REQ` = `QR` schema/section/citation parity).

---

## 3. Error Handling, Security & Privacy Mitigation Protocols
- **Fail-Closed Safe YAML (`SEC-REQ-083-01`)**: `parseSafeYamlDocument` checks UTF-8 byte length `<= 256 * 1024`, scans raw tokens/AST for `&`, `*`, `<<`, `!`/`!!`, duplicate keys, and `__proto__`/`constructor`/`prototype` before constructing `Object.create(null)` / sanitized plain records, returning `PRODUCT001` instead of throwing unhandled exceptions.
- **Anti-Drift & Branch Guard (`SEC-REQ-083-02`)**: `runAutoFix` in `check.ts` never touches citation pins; `recitePdacCitations` refuses mutating runs (`!dryRun`) with exit `1` when active Git branch matches `main`, `master`, or `release/*`.
- **Filesystem Jail & Shrink-Only Ratchet (`SEC-REQ-083-03`)**: Both `recitePdacCitations` and `migratePdacV5Artifacts` validate every path with `fs.realpathSync` containment inside `fs.realpathSync(repoRoot)` and validate `id` against `^[A-Z0-9]+(-[A-Z0-9]+)*$` prior to two-step `<id.toLowerCase()>.md` renames; `evaluatePdacV5Ratchet` fails closed (`exit 1`) on malformed JSON, extra rule keys, count increases, new IDs, or any `*-083-*` ID.
- **Data Minimization (`PRIV-REQ-083-01`)**: All `Diagnostic.file`, `PdacReciteResult`, `MigrationResult`, and `.backup/migration-*/manifest.json` entries normalize paths to `repoRoot`-relative POSIX strings, `PRODUCT002`/`PRODUCT050` format messages using keywords + RFC 6901 `field` pointers without echoing `err.data`, and `.gitignore` is verified to include `.backup/` before backup directory creation.

## 4. License Policy Compliance (`license-policy.yaml`)
Zero new external dependencies are added; all existing packages (`ajv`, `ajv-formats`, `js-yaml`, `commander`, `picocolors`) are permissive (`MIT` / `ISC`) under `license-policy.yaml`.
