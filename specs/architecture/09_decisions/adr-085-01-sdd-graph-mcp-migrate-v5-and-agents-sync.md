---
id: ADR-085-01-SDD-GRAPH-MCP-MIGRATE-V5-AND-AGENTS-SYNC
type: architecture-decision-record
title: PDaC v0.3 Transversal Integration Across SDD, MCP, Artifact Graph, Safe v5.0.0 Migration, and Zero-Drift Agent/Skill Sync
status: proposed
version: 0.1.0
schema-version: '1.0'
deciders:
  - agent-system-architect
  - ACT-TECH-LEAD
decision-date: '2026-12-08'
affects-components:
  - CMP-CORE
  - CMP-083-PDAC-V03-ENGINE
  - CMP-CLI
  - CMP-MCP-SERVER
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:9ab42b2729ff460716ff575a6bc8cce3497bde69b7a64e62dbd841a5ec18fba0
  - id: BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
    digest: sha256:f5d3c89554185efd5a77b3af7f7fda414965527682401422fe967b477aafccd0
  - id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
    digest: sha256:1639254e55bb6f228853a81042bee7e4935b480ee2f3c3a73b4effe70f761a93
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:03d659a567bb22632de671d062130e54b3ae3c8437b84ef30e2bdee6aa9bebc8
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:d1526b123142fff136464eec33ce70d827777d8a68777717b5bd6b971a1784e9
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:37f5c410075572bf9980244541cb00920e49e0bda27b8cfdfaa354739b4b75c8
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:5058ddbfc438711443f98b2baaecd347cacaa38012d664ae2f487494b4c51c34
  - id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
    digest: sha256:455241dc163dda19bf7da2cd52fe9dc2497ff109370ab2cf8ba88ff24a6139c3
  - id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
    digest: sha256:54610e5c1c9e6e862d71dccbc6ae795e9f8a47f3078f88b8fe1e696a84e20aaa
  - id: PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
    digest: sha256:1cf4b8b4b7c22b776e7bf676a443acb19f73c3fbaeb628a1470b69fc05208403
-->

# ADR-085-01: PDaC v0.3 Transversal Integration Across SDD, MCP, Artifact Graph, Safe v5.0.0 Migration, and Zero-Drift Agent/Skill Sync

## 1. Context and Problem Statement
Following `CHG-083` (PDaC v0.3 Deterministic Core) and `CHG-084` (Gherkin SB/LC Compiler & Verification Evidence), four transversal subsystems still operate on pre-v5 assumptions:
1. **SDD Integration, Scaffolding & MCP (`packages/core/src/adapters/sdd/{integration,scaffold}.ts`, `schemas/sdd/handoff.schema.json`, `packages/mcp/src/tools/lifecycle.ts`)**: `sdd integrate` still calls `replaceGherkinBlockIfApplicable` on `FR-*` artifacts and only promotes `requirements`, `securityRequirements`, `privacyRequirements`, `dataAssets`, and `privacyRopa`, omitting `LC-*`, `SB-*`, `TERM-*`, and `CON-*`. `scaffold.ts` still emits legacy `D2` frontmatter keys (`version`, `schema-version`, `category`, `derives-from`, `verifiable-by`, `acceptance-format`, `cucumber-tags`), uppercase filenames, and fenced Gherkin blocks into `FR-*` specs, while `sdd_deposit` neither accepts `LC-*`/`SB-*`/`TERM-*`/`CON-*` subgraph arrays nor normalizes `depositedPath` to a `repoRoot`-relative POSIX path.
2. **Artifact Graph, Inspector, Traceability, Task Context Packer & Exporter (`dashboard-graph.ts`, `inspector/index.ts`, `traceability.ts`, `task-context-packer.ts`, `scripts/export-active-requirements.ts`)**: `dashboard-graph.ts` explicitly filters out `term` in `NON_GRAPH_TYPES` and `/^(TERM|...)-/` in `classifyArtifactLayerAndType` and omits `TERM-*`, `LC-*`, `SB-*`, and `CON-*` nodes/edges; `inspector/index.ts` omits `TERM`, `LC`, `SB`, `CON` from `CITATION_REGEX` and `resolveCitationType`; `task-context-packer.ts` omits `specs/product` and `specs/architecture` from `CANONICAL_SPEC_DIRS`; and `scripts/export-active-requirements.ts` only parses `## 1. ...` / `derives-from`, misses `en`/`es` PDaC v0.3 headings, and emits absolute `file:///` workstation paths.
3. **v5.0.0 Migration Engine (`packages/core/src/migrate/{service,backup-manager,pdac-v5-artifact-migrator}.ts`, `packages/cli/src/commands/migrate.ts`)**: `MigrationService` does not yet orchestrate `LC-085-PDAC-V5-MIGRATION-LIFECYCLE` (`LEGACY-V4 -> BACKED-UP -> MIGRATED-V5 | MIGRATION-FAILED`) combining confined `.backup/` snapshots (`TERM-085-V5-MIGRATION-BACKUP`), collision-checked two-step lowercase filename renaming (`PRODUCT101`), legacy `D2` field stripping (`gherkin`, `verifiable-by`, `acceptance-format`, `cucumber-tags`, `enforce-bdd-variants`, `version`, `schema-version`, `derives-from` -> `derived-from`), and closed `v1alpha2` schema normalization across `FR-*`/`QR-*`/`CON-*`/`SEC-REQ-*`/`PRIV-REQ-*`, nor does it sanitize emitted backup/diagnostic paths to `repoRoot`-relative POSIX strings.
4. **Agent/Skill/Rule Ecosystem & Post-Edit Guard (`agent-templates.ts`, `skill-references.ts`, `.agent/rules/`, `AGENTS.md`, `CLAUDE.md`, `scripts/guard-post-edit.cjs`)**: Agent templates, skill references, `.agent/rules/ai-sdlc-specs.md`, and `scripts/guard-post-edit.cjs` still instruct agents to embed fenced ```gherkin blocks in `FR-*` using `derives-from`, omit `UC -> TERM -> LC -> SB`, `aisdlc pdac recite`, and `verification-evidence.json`, and `guard-post-edit.cjs` lacks `process.cwd()` path/symlink confinement before reading files.

## 2. Evaluated Architectural Options
- **Option 1: Keep legacy SDD/Graph/Migrate paths untouched and add parallel `v5-*` CLI commands and MCP tools**: Rejected. Splits the user and agent experience, duplicates maintenance surface, violates YAGNI, and leaves `aisdlc sdd integrate`, `aisdlc report dashboard`, `aisdlc inspect`, `aisdlc migrate`, and `sdd_deposit` broken on PDaC v0.3 workspaces.
- **Option 2: Introduce external YAML/migration AST packages or a separate graph database**: Rejected. Introduces unnecessary third-party dependencies, violates `license-policy.yaml` minimalism, and adds deployment complexity where deterministic in-process TypeScript modules suffice.
- **Option 3 (Selected): Surgical in-place alignment of all four transversal subsystems (`CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`, `CMP-MCP-SERVER`) with closed `v1alpha2` contracts, strict security confinement (`SEC-REQ-085-01..02`), data minimization (`PRIV-REQ-085-01`), zero new dependencies, and zero version bump in `package.json`/`.aisdlc.json`**.

## 3. Decision
We adopt **Option 3** across `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`, and `CMP-MCP-SERVER` with **zero new third-party dependencies** and **no version bump** in `package.json` or `.aisdlc.json`:
1. **SDD Promotion, Scaffolding, Handoff Schema & MCP (`FR-085-01`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)**:
   - Extend `schemas/sdd/handoff.schema.json` and `ProductHandoffSubgraph` (`packages/core/src/types/index.ts`) with typed arrays `domainLifecycles`, `structuredBehaviours`, `domainTerms`, and `constraints`.
   - Update `integration.ts` so `sdd integrate` promotes `LC-*`, `SB-*`, `TERM-*`, `CON-*`, and `BR-*` to `status: active` alongside `FR-*`/`UC-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*`, **never injects or rewrites fenced ```gherkin blocks into `FR-*` or closed `v1alpha2` artifacts**, validates canonical artifact IDs (`^(LC|SB|TERM|CON|FR|QR|UC|BR|SEC-REQ|PRIV-REQ|DATA-ASSET|PRIV-ROPA)-[A-Z0-9]+(-[A-Z0-9]+)*$`), and uses safe YAML serialization (`JSON_SCHEMA`).
   - Update `scaffold.ts` to bucket `LC-*`, `SB-*`, `TERM-*`, and `CON-*` into handoffs, discover `derived-from` (and legacy `derives-from`) children, emit closed `v1alpha2` lowercase filenames without legacy `D2` keys or fenced Gherkin in `FR-*`, and reject invalid/traversal IDs.
   - Update `packages/mcp/src/tools/lifecycle.ts` (`sdd_deposit`) to accept and validate `domainLifecycles`, `structuredBehaviours`, `domainTerms`, `constraints`, `businessRules`, `securityRequirements`, and `privacyRequirements` via canonical regexes and return only `repoRoot`-relative POSIX `depositedPath` with zero host-path leakage.
2. **PDaC v0.3 Artifact Graph, Inspector, Traceability, Context Packer & Bilingual Export (`FR-085-02`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)**:
   - Remove `'term'` from `NON_GRAPH_TYPES` and `TERM` from the exclusion regex in `dashboard-graph.ts`; register `TERM` (`domain-term`), `LC` (`domain-lifecycle`), `SB` (`structured-behaviour`), and `CON` (`constraint`) in `PREFIX_MAP`/`TYPE_LOOKUP`; emit directed edges for `uses-terms`, `subject`, `illustrates`, `covers-transition`, `derived-from`, and `verification[].scenario-ref`; guard frontmatter parsing with `parseSafeYamlFrontmatter` + prototype-pollution key filtering (`__proto__`, `constructor`, `prototype`); and verify XSS-safe escaping (`safeJsonForScript` / `escapeHtml`) in `dashboard-html.ts`.
   - Extend `inspector/index.ts`, `traceability.ts`, and `task-context-packer.ts` (`CANONICAL_SPEC_DIRS` including `specs/product`, `specs/architecture`, `specs/security`, `specs/privacy`) to index, traverse, and hydrate `TERM-*`, `LC-*`, `SB-*`, and `CON-*` with `repoRoot`-relative POSIX paths only.
   - Upgrade `scripts/export-active-requirements.ts` to extract homogeneous `en`/`es` PDaC v0.3 headings (`## Requirement` / `## Requisito`, `## Purpose` / `## Propósito`, `## Definition` / `## Definición`, `## Intent` / `## Intención`, plus legacy `## 1. ...`), read both `derived-from` and `derives-from`, include PDaC v0.3 active artifacts (`FR-*`, `QR-*`, `CON-*`, `SEC-REQ-*`, `PRIV-REQ-*`, `LC-*`, `SB-*`, `TERM-*`), and replace absolute `file:///` links with `repoRoot`-relative POSIX paths.
3. **Safe v5.0.0 Migration Engine & Test Fixtures (`FR-085-03`, `SEC-REQ-085-01`, `PRIV-REQ-085-01`)**:
   - Wire `LC-085-PDAC-V5-MIGRATION-LIFECYCLE` (`LEGACY-V4 -> BACKED-UP -> MIGRATED-V5 | MIGRATION-FAILED`) in `MigrationService` and `pdac-v5-artifact-migrator.ts`: enforce `lstatSync`/`realpathSync` confinement inside `repoRoot` on `.gitignore`, `.backup`, and every walked `specs/` entry rejecting symlinks, junctions, `..`, and `.git/`; create and verify confined `.backup/` snapshot (`TERM-085-V5-MIGRATION-BACKUP`) before any mutation (`TR-FAIL-BACKUP` aborts with zero changes on failure); pre-validate transformed frontmatters in memory and pre-check case-folding rename collisions before collision-checked two-step temporary renaming (`Original.md -> Original.md.<unique-tmp> -> original.md`, `TR-ABORT-MIGRATION` preserves backup on failure); apply **type-aware** `migrateArtifactToV1Alpha2Frontmatter` stripping full legacy `D2` keys (`version`, `schema-version`, `category`, `verifiable-by`, `acceptance-format`, `cucumber-tags`, `enforce-bdd-variants`, `gherkin`, `supersedes`, `superseded-by`, plus `derives-from` -> `derived-from`) ONLY for closed `v1alpha2` product artifact types (`functional-requirement`, `quality-requirement`, `constraint`, `use-case`, `business-rule`, `domain-term`, `domain-lifecycle`, `structured-behaviour`, `actor`, `journey`, `bounded-context`) while **preserving** required `version` and schema-valid fields on `security-requirement` (`SEC-REQ-*`) and `privacy-requirement` (`PRIV-REQ-*`); and emit strictly `repoRoot`-relative POSIX paths in `backupPath` and reports (resolving `backupPath` against `repoRoot` internally during rollback).
   - Update affected `packages/*/tests/` fixtures to closed `v1alpha2` schemas and lowercase `PRODUCT101` filenames.
4. **10 Agents, 9 Canonical Skills, Rules, Guard & `aisdlc sync` (`FR-085-04`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)**:
   - Update all 10 templates in `packages/core/src/init/agent-templates.ts`, all 9 canonical skills in `packages/core/src/init/skill-references.ts`, `.agent/rules/`, `AGENTS.md`, and `CLAUDE.md` to standardize on `UC -> TERM -> LC -> SB`, closed `v1alpha2` schemas, `aisdlc pdac recite`, `verification-evidence.json`, and `aisdlc migrate` v5.0.0.
   - Harden `scripts/guard-post-edit.cjs` with `process.cwd()` `realpath`/`lstat` confinement (never reading out-of-workspace paths or echoing host prefixes/`process.env`), detect edits to `SB-*` and `LC-*` specs alongside legacy Gherkin specs, and emit deterministic reminders for `npx aisdlc gherkin extract`, `npx aisdlc pdac recite`, and `npx aisdlc check --fix`.
   - Execute `aisdlc sync` so all native IDE configs pass `aisdlc verify skills` and `agent-native-configs-drift.spec.ts` with zero drift.

## 4. Consequences
- **Positive**: Completes end-to-end PDaC v0.3 adoption across SDD, MCP, dashboards, inspector, traceability, context packing, exports, v5.0.0 migrations, and all 10 agents/9 canonical skills with strict security confinement and GDPR data minimization.
- **Trade-offs**: Legacy v4 repositories must run `aisdlc migrate` (which safely captures `.backup/` and performs two-step lowercase renames) before strict v5.0.0 gates pass; no package version bump is performed in this PR per explicit release-timing scope.
