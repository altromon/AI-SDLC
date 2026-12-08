---
id: DSG-CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
type: spec-design
change-id: CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
title: "Technical Design: PDaC v0.3 Integration Across SDD, Graph, Inspector, Traceability, MCP, v5.0.0 Migration, and Agent/Skill Ecosystem"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS"
architecture-component: "CMP-CORE"
architecture-components:
  - "CMP-CORE"
  - "CMP-083-PDAC-V03-ENGINE"
  - "CMP-CLI"
  - "CMP-MCP-SERVER"
enclave: "SEC-ENC-DMZ"
status: draft
author: "agent-system-architect"
date: "2026-12-08"
contracts:
  - component: "CMP-CORE"
    interface: "SddPdacV03PromotionAndScaffoldContract"
    methods:
      - "integrateSddChange"
      - "scaffoldSddChange"
      - "validateCanonicalArtifactId"
  - component: "CMP-MCP-SERVER"
    interface: "McpSddDepositV03Contract"
    methods:
      - "buildDepositHandoff"
      - "mergeDepositSubgraph"
      - "registerSddDepositTool"
  - component: "CMP-CORE"
    interface: "PdacV03GraphInspectorAndExportContract"
    methods:
      - "classifyArtifactLayerAndType"
      - "buildGraphElements"
      - "inspectElement"
      - "verifyTraceability"
      - "DefaultTaskContextPacker.pack"
  - component: "CMP-CORE"
    interface: "PdacV5MigrationContract"
    methods:
      - "MigrationService.migrate"
      - "migratePdacV5Artifacts"
      - "migrateArtifactToV1Alpha2Frontmatter"
      - "renameSpecCaseSafe"
      - "runMigrate"
  - component: "CMP-CORE"
    interface: "AgentSkillGuardSyncContract"
    methods:
      - "collectAgentFiles"
      - "verifySkillsIntegrity"
pdac-scope: cited
citations:
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
    digest: sha256:c932e46c54024d98b5200cc4dd4cdb391f984cf0185b95b8c209651da9031df8
  - id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
    digest: sha256:1639254e55bb6f228853a81042bee7e4935b480ee2f3c3a73b4effe70f761a93
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:7477bd4e2a91a43ab1047553c3617a22a0889a2ca732ad4962751dfebdce04d6
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:f13356f78f861c42dae51b6a8cbe752de021a92fbb4aeb9cd1876a64f520ab87
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:0531a5cddfd30d018bdb46e9876015e2d1a5cdf50f1f7e11b4b79f04cbc3f182
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:787b69936f58589fd67dd8bc78adfa64d1d680733ce9d0b9c043677fe4f41618
  - id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
    digest: sha256:f76f82027c2e2476e3743583e9881724bbc0a93d5e72203355415770ca4bf9e8
  - id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
    digest: sha256:f4e663bd985b965ed1bf061c1564440fc8674839b6a273c0443e003d4436281e
  - id: PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
    digest: sha256:9808f2e89e52f8a71f7f1089f2270ea9bb1eebc8e678621e5bb83b4108201a4f
  - id: CMP-CORE
    digest: sha256:9b465ca2298476607f1e28bb76f78940a965d6d6a9b4968725465e4726ce4921
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:1ccbfb95b45a9b42cf7a7050a68ba7151eb57cc9d19459f54f60ef35a98fee3a
  - id: CMP-CLI
    digest: sha256:080533a2010bc8415f776cf375adeee10aec240d90810b505ae1f00575821b03
  - id: CMP-MCP-SERVER
    digest: sha256:7f9c424f4ff6383fa4433c944fc0f454cca6553cb3339688c529a4c144cc5098
  - id: ADR-085-01-SDD-GRAPH-MCP-MIGRATE-V5-AND-AGENTS-SYNC
    digest: sha256:5836e30391a7c3ad52d1e2f365ff39082bf3dc792343a5cb542fd4076aef04d6
---

# Technical Design: CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS

## 1. Hexagonal Architecture Mapping, Zero Trust Enclave & AST Quality Decomposition
Per `ADR-085-01-SDD-GRAPH-MCP-MIGRATE-V5-AND-AGENTS-SYNC`, `CHG-085` spans `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`, and `CMP-MCP-SERVER` inside enclave `SEC-ENC-DMZ`, strictly following **Hexagonal Architecture (Ports & Adapters)** and **Simplicity First (YAGNI)** with zero speculative abstractions and strict adherence to `quality-policy.yaml` (**Cyclomatic $\le 10$**, **Cognitive $\le 15$**, **Maintainability $\ge 50$**, **Function Length $\le 40$ lines**):

| Layer / Component | Target Module Paths | Surgical Responsibility |
| :--- | :--- | :--- |
| **Domain Core (`CMP-CORE`) — Workstream 1** | `schemas/sdd/handoff.schema.json`, `packages/core/src/types/index.ts`, `packages/core/src/adapters/sdd/{integration,scaffold}.ts` | Add `domainLifecycles`, `structuredBehaviours`, `domainTerms`, and `constraints` to `handoff.schema.json` and `ProductHandoffSubgraph`; stop `integration.ts` from injecting/replacing fenced ```gherkin blocks in `FR-*` or closed `v1alpha2` artifacts; promote `LC-*`/`SB-*`/`TERM-*`/`CON-*`/`BR-*` to `active`; update `scaffold.ts` to emit closed `v1alpha2` lowercase filenames without legacy `D2` fields and validate canonical IDs fail-closed (`SEC-REQ-085-02`). |
| **Driving MCP Adapter (`CMP-MCP-SERVER`) — Workstream 1** | `packages/mcp/src/tools/lifecycle.ts`, `packages/mcp/src/tools/verification.ts` | Extend `SDD_DEPOSIT_SCHEMA`, `mergeDepositSubgraph`, and `buildDepositHandoff` to accept and validate `domainLifecycles`, `structuredBehaviours`, `domainTerms`, `constraints`, `businessRules`, `securityRequirements`, and `privacyRequirements` via canonical regexes, and normalize `depositedPath` and error messages to `repoRoot`-relative POSIX strings (`PRIV-REQ-085-01`). |
| **Domain Core (`CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`) — Workstream 2** | `packages/core/src/reporters/{dashboard-graph,dashboard-html,dashboard-template}.ts`, `packages/core/src/inspector/index.ts`, `packages/core/src/verifiers/traceability.ts`, `packages/core/src/code-graph/task-context-packer.ts`, `scripts/export-active-requirements.ts` | Remove `'term'` from `NON_GRAPH_TYPES` and `TERM` from the exclusion regex in `dashboard-graph.ts`; add `TERM`/`LC`/`SB`/`CON` nodes and semantic edges (`uses-terms`, `subject`, `illustrates`, `covers-transition`, `derived-from`, `verification[].scenario-ref`) with safe YAML parsing, prototype-pollution key guards, XSS-safe `safeJsonForScript`/`escapeHtml` in `dashboard-html.ts`, and `escHtml(...)` client-side DOM XSS escaping + `TERM`/`LC`/`SB`/`CON` typology branches in `dashboard-template.ts`; extend `inspector`, `traceability`, and `task-context-packer` (`CANONICAL_SPEC_DIRS` covering `specs/product`, `specs/architecture`, `specs/security`, `specs/privacy`); upgrade `export-active-requirements.ts` for case-insensitive accent-aware `en`/`es` PDaC v0.3 headings and `repoRoot`-relative POSIX links (replacing `file:///`). |
| **Domain Core & CLI (`CMP-CORE`, `CMP-CLI`) — Workstream 3** | `packages/core/src/types/migrate.ts`, `packages/core/src/migrate/{fs-jail,backup-manager,transaction-manager,pdac-v5-artifact-migrator,service,reporter}.ts`, `packages/cli/src/commands/migrate.ts`, `packages/*/tests/` | Implement `LC-085-PDAC-V5-MIGRATION-LIFECYCLE` (`LEGACY-V4 -> BACKED-UP -> MIGRATED-V5 \| MIGRATION-FAILED`): `lstatSync`/`realpathSync` confinement on `.gitignore`, `.backup`, and every walked `specs/` entry rejecting symlinks/junctions/`..`/`.git/`; mandatory `.backup/` snapshot (`TERM-085-V5-MIGRATION-BACKUP`) before any mutation (`TR-FAIL-BACKUP` aborts with zero mutations); pre-mutation in-memory schema validation & collision-checked two-step lowercase rename (`PRODUCT101`); type-aware legacy `D2` key stripping + closed `v1alpha2` rewrite (preserving `version` on `SEC-REQ-*`/`PRIV-REQ-*`); `path.resolve(resolvedRoot, backupPath)` rollback resolution + `repoRoot`-relative POSIX paths in `backupPath`/reports; updated `packages/*/tests/` fixtures. **No version bump** in `package.json`/`.aisdlc.json`. |
| **Ecosystem & Guard (`CMP-CORE`, `CMP-CLI`) — Workstream 4** | `packages/core/src/init/{agent-templates,skill-references}.ts`, `.agent/rules/*.md`, `AGENTS.md`, `CLAUDE.md`, `scripts/guard-post-edit.cjs` + `aisdlc sync` targets | Align all 10 agents, all 9 canonical skills, IDE rules, and root directives to `UC -> TERM -> LC -> SB`, closed `v1alpha2` schemas, `aisdlc pdac recite`, and `verification-evidence.json`; confine `scripts/guard-post-edit.cjs` to `process.cwd()` with symlink rejection and `SB-*`/`LC-*` detection; run `aisdlc sync` so `verify skills` and `agent-native-configs-drift.spec.ts` pass with zero drift. |

### 1.1 Component & Sequence Diagrams (Mermaid)

```mermaid
flowchart LR
    subgraph DRIVING["Driving Adapters (CMP-CLI & CMP-MCP-SERVER)"]
        CLI["aisdlc sdd / report / inspect / verify / migrate / sync"]
        MCP["sdd_deposit / sdd_integrate / inspect_element / get_task_context"]
        HOOK["scripts/guard-post-edit.cjs"]
    end

    subgraph CORE["Domain Core (CMP-CORE & CMP-083-PDAC-V03-ENGINE)"]
        SDD["adapters/sdd/{integration,scaffold}.ts"]
        GRAPH["reporters/dashboard-graph.ts + inspector + traceability + task-context-packer"]
        MIG["migrate/{service,backup-manager,pdac-v5-artifact-migrator,fs-jail}.ts"]
        INIT["init/{agent-templates,skill-references}.ts"]
        PDAC["pdac/yaml-frontmatter.ts + schemas/product/v1alpha2"]
    end

    CLI --> SDD
    CLI --> GRAPH
    CLI --> MIG
    CLI --> INIT
    MCP --> SDD
    MCP --> GRAPH
    SDD --> PDAC
    GRAPH --> PDAC
    MIG --> PDAC
    HOOK --> PDAC
```

```mermaid
sequenceDiagram
    actor ENG as ACT-HUMAN-ENGINEER
    participant CLI as CMP-CLI (aisdlc migrate)
    participant JAIL as FileSystemJailAdapter (lstat/realpath)
    participant BKP as TimestampedBackupManagerAdapter (.backup/)
    participant MIG as pdac-v5-artifact-migrator.ts

    ENG->>CLI: aisdlc migrate --json
    CLI->>JAIL: validate repoRoot confinement (reject symlinks, .., .git/)
    CLI->>BKP: createBackup(filesToBackup) [LEGACY-V4 -> BACKED-UP]
    alt Backup fails
        BKP-->>CLI: TR-FAIL-BACKUP -> MIGRATION-FAILED (exit 2, 0 mutations)
    else Backup succeeds
        CLI->>MIG: precheck case-folding collisions + two-step lowercase rename + strip D2 -> v1alpha2
        alt Collision or schema validation error
            MIG-->>CLI: TR-ABORT-MIGRATION -> MIGRATION-FAILED (exit 2, .backup/ preserved)
        else Success
            MIG-->>CLI: TR-APPLY-V5-MIGRATION -> MIGRATED-V5 (exit 0, repoRoot-relative POSIX report)
        end
    end
```

---

## 2. Shared Contracts & Surgical Workstream Specifications

### 2.1 Workstream 1 — SDD Integration, Scaffolding, Handoff Schema & MCP (`FR-085-01`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)
- **Schema (`schemas/sdd/handoff.schema.json`) & DTO (`packages/core/src/types/index.ts`)**:
  - Add optional `string[]` properties to `subgraph`: `domainTerms` (`TERM-*`), `domainLifecycles` (`LC-*`), `structuredBehaviours` (`SB-*`), and `constraints` (`CON-*`), while keeping `requirements` required (`minItems: 1`) and preserving full backward compatibility.
- **Canonical ID Validation (`validateCanonicalArtifactId`)**:
  - Enforce `^(LC|SB|TERM|CON|FR|QR|UC|BR|ACT|JRN|BC|ABUSE|SEC-REQ|PRIV-REQ|DATA-ASSET|PRIV-ROPA|CMP|ADR|SEC-ENC)-[A-Z0-9]+(-[A-Z0-9]+)*$` across `integration.ts`, `scaffold.ts`, and `packages/mcp/src/tools/lifecycle.ts` (`sdd_deposit`). Reject `..`, `/`, `\`, control chars, or newline YAML injection fail-closed (`SEC-REQ-085-02`).
- **SDD Integration (`packages/core/src/adapters/sdd/integration.ts`)**:
  - In `syncBodyFromSpecContent`: **never** call `replaceGherkinBlockIfApplicable` when `reqId.startsWith('FR-')` or when `isClosedV1Alpha2Artifact(fm)` is true (preserving legacy behavior only for `SEC-REQ-*` / `PRIV-REQ-*` that already carry fenced blocks).
  - In `collectSubgraphPromotableIds` and `buildSubgraphFromProposalIds`: include `subgraph.domainLifecycles`, `subgraph.structuredBehaviours`, `subgraph.domainTerms`, `subgraph.constraints`, `subgraph.businessRules`, plus any `LC-*`/`SB-*`/`TERM-*`/`CON-*`/`BR-*` entries referenced in `handoff.citations`, so `sdd integrate` promotes all of them to `status: active` while keeping closed `v1alpha2` frontmatter clean (no `version` or `Historial de Revisiones` injection).
  - Add `LC-` -> `domain-lifecycle`, `SB-` -> `structured-behaviour`, `TERM-` -> `domain-term`, `CON-` -> `constraint` to `ID_PREFIX_TYPE_PAIRS`, enforce `rootDir` confinement in `materializeCanonicalArtifact` (rejecting any resolved target outside `rootDir`), and dump YAML using `yaml.dump(..., { schema: yaml.JSON_SCHEMA, indent: 2, lineWidth: -1, noRefs: true })`.
- **SDD Scaffolding (`packages/core/src/adapters/sdd/scaffold.ts`)**:
  - Extend `CitationsCollection` and `buildHandoffSubgraph` with `subTerms`, `subLifecycles`, `subBehaviours`, `subConstraints`.
  - Update `discoverDerivedRequirements` to inspect both `derived-from` and legacy `derives-from`, and discover `FR-*`, `QR-*`, `CON-*`, `SB-*`, `LC-*`, `TERM-*`.
  - Update `createGreenfieldRequirement` and `createMissingDraftRequirement` to write lowercase `PRODUCT101` filenames (`${id.toLowerCase()}.md`) and closed `v1alpha2` frontmatter (`id`, `type: functional-requirement`, `title`, `status: draft`, `derived-from`, and a valid minimal `verification` array satisfying `minItems: 1`, e.g., `verification: [{ scenario: "Draft acceptance verification for <ID> pending SB-* binding" }]`; and `quality-attribute`, `applies-to`, `verification` when scaffolding `QR-*`) with `## Requirement` / `## Rationale` and **zero** legacy `D2` keys or fenced ```gherkin blocks in `FR-*`.
- **MCP `sdd_deposit` (`packages/mcp/src/tools/lifecycle.ts`)**:
  - Extend `SDD_DEPOSIT_SCHEMA` with optional validated arrays: `domainLifecycles`, `structuredBehaviours`, `domainTerms`, `constraints`, `businessRules`, `securityRequirements`, `privacyRequirements`.
  - Validate every ID against the canonical pattern (rejecting traversal/newline injection fail-closed).
  - Normalize `depositedPath` in the JSON response to `path.relative(root, depositedPath).replace(/\\/g, '/')` so zero host path prefix is returned (`PRIV-REQ-085-01`).

### 2.2 Workstream 2 — PDaC v0.3 Graph, Inspector, Traceability, Task Context Packer & Bilingual Export (`FR-085-02`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)
- **Dashboard Graph & Template (`packages/core/src/reporters/{dashboard-graph,dashboard-html,dashboard-template}.ts`)**:
  - Remove `'term'` from `NON_GRAPH_TYPES` and remove `TERM` from `/^(HOF|AHOF|CHG|DSG|SPEC|TSK|UDF|AUDIT|DPIA)-/` in `classifyArtifactLayerAndType`.
  - Add to `PREFIX_MAP` and `TYPE_LOOKUP`:
    - `TERM` / `domain-term` -> `{ type: 'domain-term', layer: 'product' }`
    - `LC` / `domain-lifecycle` -> `{ type: 'domain-lifecycle', layer: 'product' }`
    - `SB` / `structured-behaviour` -> `{ type: 'structured-behaviour', layer: 'product' }`
    - `CON` / `constraint` -> `{ type: 'constraint', layer: 'requirement' }`
  - Emit directed semantic edges when scanning artifacts: `uses-terms` (`uses-term`), `subject` (`governs-term`), `illustrates` (`illustrates`), `covers-transition` (`covers-transition`), `derived-from` (`derived-from`), and `verification[].scenario-ref` (`verified-by-scenario`).
  - Replace raw `yaml.load` with `parseSafeYamlFrontmatter` and reject dangerous keys (`__proto__`, `constructor`, `prototype`) in node/edge indexing. Confirm `dashboard-html.ts` serializes Cytoscape elements strictly through `safeJsonForScript` and renders all labels/titles through `escapeHtml` (`SEC-REQ-085-02`), adding `TERM`, `LC`, `SB`, `CON` entries to `GRAPH_LEGEND_HTML` and `#type-filter`.
  - Harden `packages/core/src/reporters/dashboard-template.ts` (`showNodeDetails`) against client-side DOM XSS by wrapping `data.id`, `data.title || data.label || data.id`, `data.status`, `cleanMetaPath`, `metaHref`, `data.upstream`, and `data.downstream` in `escHtml(...)`, and add explicit typology branches for `domain-term`, `domain-lifecycle`, `structured-behaviour`, and `constraint`.
- **Inspector (`packages/core/src/inspector/index.ts`)**:
  - Add `TERM`, `LC`, `SB`, `CON` to `CITATION_REGEX` and `resolveCitationType`.
  - Extend `extractNormativeWithIncrements` to recognize homogeneous `en`/`es` PDaC v0.3 headings (`## Requirement` / `## Requisito`, `## Purpose` / `## Propósito`, `## Definition` / `## Definición`, `## Intent` / `## Intención`, `## Rule` / `## Regla`).
  - Ensure all emitted `filePath` values are `repoRoot`-relative POSIX strings.
- **Traceability (`packages/core/src/verifiers/traceability.ts`)**:
  - Recognize `derived-from` alongside `derives-from`, `verification[].scenario-ref` (`SB-*`), `TERM-*`, `LC-*`, `SB-*`, and `CON-*` upstream/downstream traces cleanly with zero false-positive broken links.
- **Task Context Packer (`packages/core/src/code-graph/task-context-packer.ts`)**:
  - Expand `CANONICAL_SPEC_DIRS` to include `'specs/product'`, `'specs/architecture'`, `'specs/security'`, `'specs/privacy'` (alongside existing subdirs) so `TERM-*`, `LC-*`, `SB-*`, `CON-*`, `FR-*`, `QR-*`, `UC-*`, `BR-*`, `CMP-*`, `ADR-*` are all indexed and hydrated via `get_task_context`, using `parseSafeYamlFrontmatter` (safe YAML) and `redactSensitiveText`.
- **Bilingual Active Requirements Export (`scripts/export-active-requirements.ts`)**:
  - Upgrade `extractNormativeText` with a case-insensitive, accent-aware bilingual heading regex to extract homogeneous `en`/`es` PDaC v0.3 sections (`## Requirement` / `## Requisito`, `## Purpose` / `## Propósito`, `## Definition` / `## Definición`, `## Intent` / `## Intención`, `## Rule` / `## Regla`, plus legacy `## 1. ...`).
  - Support both `derived-from` and `derives-from` in summary rows; add a PDaC v0.3 Domain Model layer (`LC-*`, `SB-*`, `TERM-*`) and ensure `CON-*` (`type: constraint`) is classified.
  - Replace `file:///${art.file.replace(/\\/g, '/')}` with `repoRoot`-relative POSIX links `[${relPath}](${relPath})` so zero absolute host paths are ever exported (`PRIV-REQ-085-01`).

### 2.3 Workstream 3 — Safe `aisdlc migrate` v5.0.0 Engine & Test Fixtures (`FR-085-03`, `SEC-REQ-085-01`, `PRIV-REQ-085-01`)
- **Lifecycle & Confinement (`packages/core/src/migrate/{fs-jail,backup-manager,transaction-manager,pdac-v5-artifact-migrator,service,reporter}.ts`, `packages/core/src/types/migrate.ts`, `packages/cli/src/commands/migrate.ts`)**:
  - Add optional `lifecycleState?: 'LEGACY-V4' | 'BACKED-UP' | 'MIGRATED-V5' | 'MIGRATION-FAILED'` and `v5Migration?: { renamedFiles: string[]; normalizedArtifacts: string[]; strippedLegacyKeys: string[] }` to `MigrationResult` (`types/migrate.ts`).
  - **Confinement (`FileSystemJailAdapter`, `TimestampedBackupManagerAdapter`, & `pdac-v5-artifact-migrator.ts`)**: Validate `.gitignore`, `.backup`, every walked `specs/` entry (`if (e.isSymbolicLink()) throw ERR_SYMLINK_ESCAPE_DETECTED`), and every source, target, and existing ancestor with `fs.lstatSync` and `fs.realpathSync` **before** any write, rejecting symlinks, NTFS junctions, `..`, targets escaping `repoRoot`, and `.git/` segments (`SEC-REQ-085-01`).
  - **Migration Candidate Detection & Pre-Mutation Backup (`service.ts`, `LEGACY-V4 -> BACKED-UP` or `TR-FAIL-BACKUP -> MIGRATION-FAILED`)**: `MigrationService.executeMigration` (`service.ts`) MUST include v5 spec migration candidates when deciding whether to run backup + mutation (never early-returning when only spec migration is needed). Collect all governed files AND candidate legacy spec files to be renamed/rewritten into `filesToBackup`, create `.backup/migration-<ts>-<rand>/` (after ensuring `.backup/` is in `.gitignore` under confinement), and verify `manifest.json` exists BEFORE mutating or renaming any file. Any backup error immediately returns `exitCode: 2`, `lifecycleState: 'MIGRATION-FAILED'` with zero workspace mutations.
  - **Pre-Mutation In-Memory Validation & Collision-Checked Two-Step Lowercase Rename (`pdac-v5-artifact-migrator.ts`)**:
    - Compute and `validateArtifactSchema`-verify all transformed frontmatters AND pre-compute all `fromRel -> toRel` mappings to detect any distinct case-folding collision (two different source files mapping to the same `toRel`, or an existing distinct file at `toRel` whose real basename differs) **in memory before executing any disk rename or write**. On collision or schema validation error, abort via `TR-ABORT-MIGRATION` (`MIGRATION-FAILED`, `exitCode: 2`) preserving `.backup/` with zero disk mutations.
    - Pass `'--'` separator in `git mv` / `git ls-files` invocations to prevent option-injection on filenames starting with `-`.
    - Use collision-checked unique temporary filename (`${from}.__case_tmp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}__`) in the same directory (`Original.md -> Original.md.<unique-tmp> -> original.md`), tracking completed renames so any rename failure reverts completed renames and any `.tmp` file before aborting.
  - **Type-Aware Legacy `D2` Field Stripping & Closed `v1alpha2` Rewrite**:
    - `migrateArtifactToV1Alpha2Frontmatter` MUST be **type-aware**: strip full `D2` keys (`version`, `schema-version`, `category`, `verifiable-by`, `acceptance-format`, `enforce-bdd-variants`, `cucumber-tags`, `gherkin`, `supersedes`, `superseded-by`) ONLY for closed `v1alpha2` product artifact types (`functional-requirement`, `quality-requirement`, `constraint`, `use-case`, `business-rule`, `domain-term`, `domain-lifecycle`, `structured-behaviour`, `actor`, `journey`, `bounded-context`), while **preserving** required `version` and schema-valid fields on `security-requirement` (`SEC-REQ-*`) and `privacy-requirement` (`PRIV-REQ-*`), and mapping `derives-from` -> `derived-from` and `type: requirement` -> `functional-requirement` / `quality-requirement` / `constraint` by ID prefix `FR-`/`QR-`/`CON-`.
    - Validate each rewritten artifact against its schema (`validateArtifactSchema`) during the pre-mutation in-memory pass; if validation fails, restore backup / abort via `TR-ABORT-MIGRATION` (`MIGRATION-FAILED`).
  - **Rollback Path Resolution & Data Minimization (`transaction-manager.ts`, `backup-manager.ts`, `PRIV-REQ-085-01`)**: Resolve `backupPath` via `path.resolve(resolvedRoot, backupPath)` inside `rollbackSync` / `restoreBackup`, while normalizing `result.backupPath`, `details[].file`, `v5Migration.*`, and `manifest.json` entries strictly to `repoRoot`-relative POSIX paths in emitted `MigrationResult`, manifests, and reports; never echo raw stripped scalar values or host path prefixes in errors or reports.
  - **No Version Bump**: `package.json` and `.aisdlc.json` versions remain unchanged in this PR.
- **Test Fixtures (`packages/*/tests/`)**:
  - Update affected legacy test fixtures to closed `v1alpha2` schemas and `PRODUCT101` lowercase naming without weakening any assertion.

### 2.4 Workstream 4 — 10 Agents, 9 Canonical Skills, Rules, Guard & Zero-Drift Sync (`FR-085-04`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)
- **All 10 Agent Templates (`packages/core/src/init/agent-templates.ts`)**:
  - Update every specialist prompt (`agent-product-analyst`, `agent-threat-modeler`, `agent-privacy-officer`, `agent-system-architect`, `agent-qa-engineer`, `agent-developer`, `agent-expert-user`, `agent-devops`, `agent-auditor`, `agent-adversary`) to reference the PDaC v0.3 `UC -> TERM -> LC -> SB` model, `derived-from` (not `derives-from`), closed `v1alpha2` schemas (`PRODUCT101` lowercase filenames), `aisdlc pdac recite`, and `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`), removing instructions to embed fenced ```gherkin blocks inside `FR-*`.
- **All 9 Canonical Skill References (`packages/core/src/init/skill-references.ts`)**:
  - Update all **9** canonical skills (`aisdlc-greenfield`, `aisdlc-increment`, `aisdlc-legacy-onboarding`, `aisdlc-bdd-gherkin`, `aisdlc-inspector`, `aisdlc-spot-audit`, `aisdlc-security-sca-triage`, `aisdlc-doctor-migrate`, `aisdlc-release-compliance`) to reflect PDaC v0.3 workflows, `aisdlc pdac recite`, `verification-evidence.json`, and `aisdlc migrate` v5.0.0, while preserving all existing assertions in `agent-native-configs-drift.spec.ts`.
- **Rules & Directives (`.agent/rules/ai-sdlc-{specs,testing,code}.md`, `AGENTS.md`, `CLAUDE.md`)**:
  - Align `.agent/rules/ai-sdlc-specs.md`, `.agent/rules/ai-sdlc-testing.md`, `.agent/rules/ai-sdlc-code.md`, `AGENTS.md`, and `CLAUDE.md` with PDaC v0.3 (`UC -> TERM -> LC -> SB`, `derived-from`, `aisdlc pdac recite`, `verification-evidence.json`).
- **Confined Post-Edit Guard (`scripts/guard-post-edit.cjs`)**:
  - Resolve `const repoRoot = fs.realpathSync(process.cwd())`, reject any `tool_input.Path` containing `..` or resolving (via `lstatSync`/`realpathSync`) outside `repoRoot` before reading any file (`SEC-REQ-085-02`).
  - Normalize in-workspace paths to `repoRoot`-relative POSIX strings, never echo out-of-workspace absolute paths or `process.env` (`PRIV-REQ-085-01`).
  - Detect edits to `SB-*` and `LC-*` specs (by filename pattern `/(^|\/)(sb|lc)-.*\.md$/i` or frontmatter `type: structured-behaviour|domain-lifecycle`) as well as legacy fenced ```gherkin specs, and emit deterministic reminders to run `npx aisdlc gherkin extract`, `npx aisdlc pdac recite`, and `npx aisdlc check --fix`.
- **Zero-Drift Sync (`aisdlc sync`)**:
  - Run `pnpm exec tsx packages/cli/src/index.ts sync` so all generated IDE agent/skill configs match `agent-templates.ts` and `skill-references.ts` byte-for-byte, verified by `aisdlc verify skills` and `agent-native-configs-drift.spec.ts`.

---

## 3. Security, Privacy & License Compliance
- **Security (`SEC-REQ-085-01..02`)**: `lstatSync`/`realpathSync` confinement in `migrate` and `guard-post-edit.cjs`, fail-closed pre-mutation backup gate, collision-checked two-step lowercase rename, canonical artifact ID validation and safe YAML serialization in SDD/MCP, and prototype-pollution guards + `safeJsonForScript`/`escapeHtml` in dashboard graph rendering.
- **Privacy (`PRIV-REQ-085-01`)**: Gitignored `.backup/` confinement, strictly `repoRoot`-relative POSIX paths across migration reports, backup manifests, graph/inspector/traceability/context-pack/active-requirements exports, MCP `sdd_deposit` responses, and `guard-post-edit.cjs` diagnostics, with zero OS usernames, Git emails, or `process.env` dumps.
- **Licenses (`license-policy.yaml`)**: Zero new third-party dependencies.
