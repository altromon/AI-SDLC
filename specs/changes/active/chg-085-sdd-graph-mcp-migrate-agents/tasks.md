---
id: TSK-PLAN-CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
type: task-plan
change-id: CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
title: 'Verifiable Task Breakdown: PDaC v0.3 Integration Across SDD, Graph, Inspector, Traceability, MCP, v5.0.0 Migration, and Agent/Skill Ecosystem'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 1
  human-review-plan-count: 4
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-085-01
    title: Align SDD integration, scaffolding, handoff schema, and MCP sdd_deposit with PDaC v0.3 (LC, SB, TERM, CON), no Gherkin-in-FR injection, canonical ID validation, and relative POSIX paths
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- integration scaffold lifecycle sdd
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-MCP-SERVER
    implements-contracts:
      - SddPdacV03PromotionAndScaffoldContract.integrateSddChange
      - SddPdacV03PromotionAndScaffoldContract.scaffoldSddChange
      - SddPdacV03PromotionAndScaffoldContract.validateCanonicalArtifactId
      - McpSddDepositV03Contract.buildDepositHandoff
      - McpSddDepositV03Contract.mergeDepositSubgraph
      - McpSddDepositV03Contract.registerSddDepositTool
    satisfies-requirements:
      - FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
      - SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
      - PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
  - id: TSK-085-02
    title: Enable complete PDaC v0.3 TERM, LC, SB, and CON coverage across dashboard-graph, XSS-safe dashboard HTML, inspector, traceability, task-context-packer, and bilingual active-requirements export
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- dashboard-graph inspector traceability task-context-packer export-active-requirements
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-083-PDAC-V03-ENGINE
      - CMP-CLI
    implements-contracts:
      - PdacV03GraphInspectorAndExportContract.classifyArtifactLayerAndType
      - PdacV03GraphInspectorAndExportContract.buildGraphElements
      - PdacV03GraphInspectorAndExportContract.inspectElement
      - PdacV03GraphInspectorAndExportContract.verifyTraceability
      - PdacV03GraphInspectorAndExportContract.DefaultTaskContextPacker.pack
    satisfies-requirements:
      - FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
      - SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
      - PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
  - id: TSK-085-03
    title: Implement safe aisdlc migrate v5.0.0 engine with confined .backup snapshot, collision-checked two-step lowercase rename, legacy D2 stripping to closed v1alpha2, relative POSIX reports, and updated test fixtures (no version bump)
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- migrate pdac-v5-artifact-migrator backup-manager fs-jail
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-083-PDAC-V03-ENGINE
      - CMP-CLI
    implements-contracts:
      - PdacV5MigrationContract.MigrationService.migrate
      - PdacV5MigrationContract.migratePdacV5Artifacts
      - PdacV5MigrationContract.migrateArtifactToV1Alpha2Frontmatter
      - PdacV5MigrationContract.renameSpecCaseSafe
      - PdacV5MigrationContract.runMigrate
    satisfies-requirements:
      - FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
      - SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
      - PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
  - id: TSK-085-04
    title: Update all 10 agent templates, 9 canonical skill references, .agent/rules, AGENTS.md, CLAUDE.md, and workspace-confined PDaC v0.3 guard-post-edit.cjs, then run aisdlc sync with zero drift
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- agent-native-configs-drift guard-post-edit && pnpm run verify:skills
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
    implements-contracts:
      - AgentSkillGuardSyncContract.collectAgentFiles
      - AgentSkillGuardSyncContract.verifySkillsIntegrity
    satisfies-requirements:
      - FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
      - SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
      - PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
  - id: TSK-085-05
    title: Author executable root BDD step definitions for CHG-085 SB/LC/SEC/PRIV features emitting fresh verification-evidence.json and verify full test and quality gate suite
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: AUTONOMOUS
    verification:
      method: cucumber-bdd
      command-or-criteria: pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
      - CMP-MCP-SERVER
    implements-contracts:
      - SddPdacV03PromotionAndScaffoldContract.integrateSddChange
      - PdacV03GraphInspectorAndExportContract.buildGraphElements
      - PdacV5MigrationContract.MigrationService.migrate
      - AgentSkillGuardSyncContract.verifySkillsIntegrity
    satisfies-requirements:
      - FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
      - FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
      - FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
      - FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
      - SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
      - SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
      - PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
supersedes: null
superseded-by: null
---

# Verifiable Task Breakdown: CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS

## 1. Human Autonomy and Governance Classification Matrix

| Autonomy Mode | Badge | Activation Criterion | Agent & Human Behavior |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Bounded BDD step suite authoring and verification evidence wiring governed by approved specs (`1` task). | Autonomous execution with full unit, BDD, and Quality Gate verification. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | SDD/MCP contract changes, graph/inspector/exporter security hardening, v5.0.0 filesystem migration confinement, and 10-agent/9-skill template sync (`4` tasks). | Requires Human Gate 1 plan approval prior to implementation. |
| **`AMBIGUOUS`** | 🟠 | Unresolved product or architectural ambiguity (`0` tasks in `CHG-085`). | Blocked until upstream clarification. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Destructive production infrastructure or irreversible key operations (`0` tasks). | Direct human execution only. |

---

## 2. Detailed Atomic Tasks, Touch-Scope & Verification Checkpoints

### `TSK-085-01`: SDD Integration, Scaffolding, Handoff Schema & MCP `sdd_deposit` PDaC v0.3 Alignment
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`, `CMP-MCP-SERVER`
- **Scope**: Extend `schemas/sdd/handoff.schema.json` and `ProductHandoffSubgraph` (`packages/core/src/types/index.ts`) with `domainLifecycles`, `structuredBehaviours`, `domainTerms`, and `constraints`. Update `packages/core/src/adapters/sdd/integration.ts` to stop injecting/replacing fenced ```gherkin blocks into `FR-*` or closed `v1alpha2` artifacts, promote `LC-*`/`SB-*`/`TERM-*`/`CON-*`/`BR-*` to `active` alongside `FR-*`/`UC-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*`, validate canonical IDs fail-closed (`SEC-REQ-085-02`), enforce `rootDir` confinement in `materializeCanonicalArtifact`, and serialize YAML safely (`JSON_SCHEMA`). Update `packages/core/src/adapters/sdd/scaffold.ts` to carry `LC-*`/`SB-*`/`TERM-*`/`CON-*`, discover `derived-from` children, and update `createGreenfieldRequirement` / `createMissingDraftRequirement` to emit closed `v1alpha2` lowercase filenames with a valid minimal `verification` array (`minItems: 1`, e.g. `verification: [{ scenario: "Draft acceptance verification for <ID> pending SB-* binding" }]`) on scaffolded `FR-*` (and `quality-attribute`, `applies-to`, `verification` when scaffolding `QR-*`) without legacy `D2` keys or fenced Gherkin in `FR-*`. Update `packages/mcp/src/tools/lifecycle.ts` (`sdd_deposit`) to accept/validate PDaC v0.3 subgraph arrays and return strictly `repoRoot`-relative POSIX `depositedPath` (`PRIV-REQ-085-01`).
- **files-touched**:
  - `schemas/sdd/handoff.schema.json`
  - `packages/core/src/types/index.ts`
  - `packages/core/src/adapters/sdd/integration.ts`
  - `packages/core/src/adapters/sdd/scaffold.ts`
  - `packages/mcp/src/tools/lifecycle.ts`
  - `packages/mcp/src/tools/verification.ts`
- **Verification**: `pnpm test -- integration scaffold lifecycle sdd`

### `TSK-085-02`: Complete PDaC v0.3 Artifact Graph, Inspector, Traceability, Task Context Packer & Bilingual Export
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`
- **Scope**: Remove `'term'` from `NON_GRAPH_TYPES` and `TERM` from `classifyArtifactLayerAndType` exclusions in `packages/core/src/reporters/dashboard-graph.ts`; register `TERM-*` (`domain-term`), `LC-*` (`domain-lifecycle`), `SB-*` (`structured-behaviour`), and `CON-*` (`constraint`) nodes and semantic edges (`uses-terms`, `subject`, `illustrates`, `covers-transition`, `derived-from`, `verification[].scenario-ref`) with safe YAML frontmatter parsing, prototype-pollution key filtering, and XSS-safe HTML/JSON serialization in `dashboard-html.ts` (`SEC-REQ-085-02`). Update `packages/core/src/reporters/dashboard-template.ts` (`showNodeDetails`) to eliminate client-side DOM XSS by wrapping `data.id`, `data.title || data.label || data.id`, `data.status`, `cleanMetaPath`, `metaHref`, `data.upstream`, and `data.downstream` in `escHtml(...)`, and add typology branches for `domain-term`, `domain-lifecycle`, `structured-behaviour`, and `constraint`. Extend `packages/core/src/inspector/index.ts`, `packages/core/src/verifiers/traceability.ts`, and `packages/core/src/code-graph/task-context-packer.ts` (`CANONICAL_SPEC_DIRS` covering `specs/product`, `specs/architecture`, `specs/security`, `specs/privacy`) to traverse and hydrate all PDaC v0.3 artifacts using `repoRoot`-relative POSIX paths. Upgrade `scripts/export-active-requirements.ts` with a case-insensitive accent-aware bilingual heading regex supporting homogeneous `en`/`es` PDaC v0.3 headings, `derived-from`, active `LC-*`/`SB-*`/`TERM-*`/`CON-*` artifacts, and relative POSIX links (replacing `file:///` host paths per `PRIV-REQ-085-01`).
- **files-touched**:
  - `packages/core/src/reporters/dashboard-graph.ts`
  - `packages/core/src/reporters/dashboard-html.ts`
  - `packages/core/src/reporters/dashboard-template.ts`
  - `packages/core/src/inspector/index.ts`
  - `packages/core/src/verifiers/traceability.ts`
  - `packages/core/src/code-graph/task-context-packer.ts`
  - `scripts/export-active-requirements.ts`
- **Verification**: `pnpm test -- dashboard-graph inspector traceability task-context-packer export-active-requirements`

### `TSK-085-03`: Safe `aisdlc migrate` v5.0.0 Engine (`LC-085` Lifecycle, Backup, Two-Step Rename, `v1alpha2` Rewrite) & Test Fixtures
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`
- **Scope**: Wire `LC-085-PDAC-V5-MIGRATION-LIFECYCLE` (`LEGACY-V4 -> BACKED-UP -> MIGRATED-V5 | MIGRATION-FAILED`) across `packages/core/src/migrate/{service,backup-manager,transaction-manager,fs-jail,pdac-v5-artifact-migrator,reporter}.ts`, `packages/core/src/types/migrate.ts`, and `packages/cli/src/commands/migrate.ts`: enforce `lstatSync`/`realpathSync` confinement on `.gitignore`, `.backup`, and every walked `specs/` entry (`if (e.isSymbolicLink()) throw ERR_SYMLINK_ESCAPE_DETECTED`) before any write, rejecting symlinks, NTFS junctions, `..`, and `.git/` (`SEC-REQ-085-01`); ensure `MigrationService.executeMigration` (`service.ts`) includes v5 spec migration candidates when deciding whether to run backup + mutation (no early-return when only spec migration is needed); capture and verify gitignored `.backup/` snapshot (`TERM-085-V5-MIGRATION-BACKUP`) before any mutation (`TR-FAIL-BACKUP` aborts with zero changes); perform pre-mutation in-memory validation (compute & `validateArtifactSchema`-verify all transformed frontmatters and pre-check case-folding rename collisions before any disk rename or write), pass `'--'` in `git mv`/`git ls-files`, and track completed two-step renames to revert them on failure (`PRODUCT101`); implement type-aware `migrateArtifactToV1Alpha2Frontmatter` stripping full `D2` keys only on closed `v1alpha2` product types while preserving required `version` and schema-valid fields on `SEC-REQ-*`/`PRIV-REQ-*`; resolve `backupPath` via `path.resolve(resolvedRoot, backupPath)` inside `rollbackSync`/`restoreBackup` while emitting strictly `repoRoot`-relative POSIX paths in `MigrationResult`, manifests, and JSON/terminal reports (`PRIV-REQ-085-01`). Update affected test fixtures in `packages/*/tests/` to closed `v1alpha2` schemas and lowercase naming. **Explicit constraint: NO version bump in `package.json` or `.aisdlc.json`.**
- **files-touched**:
  - `packages/core/src/types/migrate.ts`
  - `packages/core/src/migrate/fs-jail.ts`
  - `packages/core/src/migrate/backup-manager.ts`
  - `packages/core/src/migrate/transaction-manager.ts`
  - `packages/core/src/migrate/pdac-v5-artifact-migrator.ts`
  - `packages/core/src/migrate/service.ts`
  - `packages/core/src/migrate/reporter.ts`
  - `packages/cli/src/commands/migrate.ts`
  - `packages/core/tests`
  - `packages/cli/tests`
- **Verification**: `pnpm test -- migrate pdac-v5-artifact-migrator backup-manager fs-jail`

### `TSK-085-04`: Align All 10 Agents, 9 Canonical Skills, Rules, Directives, Confined `guard-post-edit.cjs` & Zero-Drift `aisdlc sync`
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`, `CMP-CLI`
- **Scope**: Update all 10 agent templates in `packages/core/src/init/agent-templates.ts`, all **9** canonical skill references in `packages/core/src/init/skill-references.ts` (preserving existing assertions in `agent-native-configs-drift.spec.ts`), `.agent/rules/ai-sdlc-{specs,testing,code}.md`, `AGENTS.md`, and `CLAUDE.md` to reflect `UC -> TERM -> LC -> SB`, `derived-from`, closed `v1alpha2` schemas, `aisdlc pdac recite`, `verification-evidence.json`, and `aisdlc migrate` v5.0.0. Harden `scripts/guard-post-edit.cjs` with `process.cwd()` `lstatSync`/`realpathSync` confinement (rejecting out-of-workspace/symlink paths before reading, normalizing paths to relative POSIX, zero `process.env` dumps per `SEC-REQ-085-02` & `PRIV-REQ-085-01`) and `SB-*`/`LC-*` edit detection emitting reminders for `npx aisdlc gherkin extract`, `npx aisdlc pdac recite`, and `npx aisdlc check --fix`. Run `pnpm exec tsx packages/cli/src/index.ts sync` so `aisdlc verify skills` and `agent-native-configs-drift.spec.ts` pass with zero drift.
- **files-touched**:
  - `packages/core/src/init/agent-templates.ts`
  - `packages/core/src/init/skill-references.ts`
  - `.agent/rules/ai-sdlc-specs.md`
  - `.agent/rules/ai-sdlc-testing.md`
  - `.agent/rules/ai-sdlc-code.md`
  - `AGENTS.md`
  - `CLAUDE.md`
  - `scripts/guard-post-edit.cjs`
- **Verification**: `pnpm test -- agent-native-configs-drift guard-post-edit && pnpm run verify:skills`

### `TSK-085-05`: Executable Root BDD Step Definitions for `CHG-085` & Full Verification Evidence Gate
- **Mode**: `AUTONOMOUS` 🟢 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`, `CMP-CLI`, `CMP-MCP-SERVER`
- **Scope**: Extract/compile all `CHG-085` `SB-085-*`, active `LC-085-PDAC-V5-MIGRATION-LIFECYCLE`, `SPEC-CHG-085-*`, `SEC-REQ-085-*`, and `PRIV-REQ-085-01` `.feature` files via `pnpm exec tsx packages/cli/src/index.ts gherkin extract`, author 1:1 paired executable TypeScript step definitions (`tests/steps/<stem>.steps.ts`) and Vitest BDD runner (`tests/steps/chg-085.steps.spec.ts`) asserting real `@aisdlc/core`, `@aisdlc/cli`, `@aisdlc/mcp`, and `guard-post-edit.cjs` behavior, emit fresh `reports/verification-evidence.json`, and verify `pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck` pass with exit code `0`.
- **files-touched**:
  - `tests/features`
  - `tests/steps`
  - `packages/core/tests`
  - `packages/cli/tests`
  - `packages/mcp/tests`
- **Verification**: `pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck`
