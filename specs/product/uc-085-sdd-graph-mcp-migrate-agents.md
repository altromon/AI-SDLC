---
id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
type: use-case
title: Integrate PDaC v0.3 Across SDD, Graph, Inspector, Traceability, MCP, v5.0.0 Migration, and Agent/Skill Ecosystem
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
  - TERM-085-V5-MIGRATION-BACKUP
---


# UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS: Integrate PDaC v0.3 Across SDD, Graph, Inspector, Traceability, MCP, v5.0.0 Migration, and Agent/Skill Ecosystem

## Summary
As an ACT-HUMAN-ENGINEER
I want SDD integration/scaffolding and MCP tools to natively support `LC-*`, `SB-*`, `TERM-*`, and `CON-*` without injecting fenced Gherkin blocks into `FR-*`, the dashboard graph, inspector, traceability verifier, task context packer, and bilingual active requirements exporter to traverse the complete PDaC v0.3 artifact graph, `aisdlc migrate` v5.0.0 to safely upgrade legacy repositories with automatic backup and two-step lowercase renaming, and all 10 agents, 8 skills, IDE rules, and post-edit hooks to be updated and synced via `aisdlc sync`
To achieve end-to-end PDaC v0.3 (`v1alpha2`) consistency across every CLI command, MCP tool, migration path, and AI agent workflow.

## Preconditions
- `[PRE-1]` Active SDD workspaces, `schemas/sdd/handoff.schema.json`, and MCP tool handlers (`packages/mcp/src/tools/`) are accessible and configured for PDaC v0.3 (`v1alpha2`) artifact references.
- `[PRE-2]` Canonical product specifications under `specs/product/` include `UC-*`, `TERM-*`, `LC-*`, `SB-*`, `BR-*`, `FR-*`, `QR-*`, and `CON-*` artifacts with valid frontmatter and homogeneous `en` or `es` headings.
- `[PRE-3]` A repository running `aisdlc migrate` v5.0.0 has writable filesystem access to create an automatic backup (`TERM-085-V5-MIGRATION-BACKUP`) and perform two-step temporary renames safely on Windows, macOS, or Linux.
- `[PRE-4]` Canonical templates in `packages/core/src/init/agent-templates.ts`, `packages/core/src/init/skill-references.ts`, `.agent/rules/`, `AGENTS.md`, `CLAUDE.md`, and `scripts/guard-post-edit.cjs` are available for `aisdlc sync` and drift verification.

## Main Flow
1. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` runs SDD scaffolding (`sdd change:new`), MCP deposit (`sdd_deposit`), and integration (`sdd integrate`); `@aisdlc/core` and `@aisdlc/mcp` carry `LC-*`, `SB-*`, `TERM-*`, and `CON-*` references in handoffs, promote `LC-*`/`SB-*`/`TERM-*` to `active` alongside `FR-*`/`UC-*`/`BR-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*`, and never inject fenced ```gherkin blocks into `FR-*` files.
2. `ACT-HUMAN-ENGINEER` or CI runs `aisdlc report dashboard`, `aisdlc inspect`, `aisdlc verify traceability`, `aisdlc context pack`, and `scripts/export-active-requirements.ts`; `@aisdlc/core` builds the complete `TERM-085-PDAC-ARTIFACT-GRAPH` (with `TERM`, `LC`, `SB`, `CON` nodes and edges) and exports active requirements supporting both `en` and `es` headings.
3. `ACT-HUMAN-ENGINEER` runs `aisdlc migrate` on a legacy v4 workspace; `MigrationService` creates `TERM-085-V5-MIGRATION-BACKUP` (`LEGACY-V4 -> BACKED-UP`), executes two-step case-insensitive-safe lowercase filename renaming (`PRODUCT101`), strips deprecated legacy `D2` fields, and rewrites `FR`/`QR`/`CON`/`SEC-REQ`/`PRIV-REQ` artifacts to closed `v1alpha2` schemas (`BACKED-UP -> MIGRATED-V5`).
4. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` runs `aisdlc sync`, `aisdlc verify skills`, and `agent-native-configs-drift.spec.ts`; all 10 agents, 8 skills, IDE rules, `AGENTS.md`, `CLAUDE.md`, and `scripts/guard-post-edit.cjs` reflect the `UC -> TERM -> LC -> SB` model, PDaC v0.3 rules, `aisdlc pdac recite`, and `verification-evidence.json` with zero drift.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` SDD integration injects fenced ```gherkin blocks into `FR-*` files, omits `LC-*`/`SB-*`/`TERM-*` promotion, or SDD scaffold/handoff/MCP tools reject or drop `LC-*`, `SB-*`, `TERM-*`, or `CON-*` references.
- `[FAIL-2 -> PRE-2]` `dashboard-graph.ts` excludes `TERM-*` or omits `LC-*`/`SB-*`/`CON-*` nodes/edges, `inspector`/`traceability`/`task-context-packer` fail to resolve PDaC v0.3 relations, or `export-active-requirements.ts` fails on `en`/`es` PDaC v0.3 headings.
- `[FAIL-3 -> BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT]` `aisdlc migrate` v5.0.0 fails backup creation, hits a case-insensitive filename rename collision, leaves legacy `D2` fields behind, or produces artifacts that fail closed `v1alpha2` schema validation (`MIGRATION-FAILED`).
- `[FAIL-4 -> PRE-4]` Any of the 10 agents, 8 skills, `.agent/rules/`, `AGENTS.md`, `CLAUDE.md`, or `scripts/guard-post-edit.cjs` drifts from PDaC v0.3 rules or fails `aisdlc verify skills` or `agent-native-configs-drift.spec.ts`.

## Non-Functional Constraints
- **Cross-Platform Filesystem Safety**: Lowercase filename renaming (`PRODUCT101`) MUST use a two-step temporary rename so case-only renames succeed deterministically on Windows NTFS and macOS APFS case-insensitive volumes.
- **Zero Regression Across Verification Gates**: `aisdlc inspect`, `aisdlc report dashboard`, `aisdlc verify traceability`, `aisdlc verify skills`, and `agent-native-configs-drift.spec.ts` MUST all pass green.
- **Deterministic Sync Parity**: Running `aisdlc sync` twice consecutively MUST produce zero file diffs across all generated IDE agent and skill configurations.
