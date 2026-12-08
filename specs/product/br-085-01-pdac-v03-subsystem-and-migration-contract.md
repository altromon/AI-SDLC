---
id: BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
type: business-rule
title: PDaC v0.3 Transversal Subsystem, Safe v5.0.0 Migration, and Agent/Skill Sync Parity Contract
status: active
applies-to:
  - BC-AI-SDLC-GOVERNANCE
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
  - TERM-085-V5-MIGRATION-BACKUP
---


## Rule

All AI-SDLC transversal subsystems, the v5.0.0 migration engine, and the agent/skill/rule ecosystem MUST enforce four non-negotiable invariants:
1. **Clean PDaC v0.3 SDD Promotion & MCP Parity**: `sdd integrate` MUST promote `LC-*`, `SB-*`, and `TERM-*` artifacts to `active` alongside `FR-*`/`UC-*`/`BR-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*` and MUST NOT inject fenced ```gherkin blocks into `FR-*` files. SDD scaffolding, `schemas/sdd/handoff.schema.json`, and MCP tools (`sdd_deposit` and related lifecycle/verification tools) MUST carry `LC-*`, `SB-*`, `TERM-*`, and `CON-*` references under `v1alpha2` contracts.
2. **Complete Graph, Traceability, Context, and Bilingual Export Coverage**: `dashboard-graph.ts` MUST NOT exclude `term` in `NON_GRAPH_TYPES`, and `dashboard-graph.ts`, `inspector/index.ts`, `verifiers/traceability.ts`, and `task-context-packer.ts` MUST index and traverse `TERM-*`, `LC-*`, `SB-*`, and `CON-*` nodes and edges. `scripts/export-active-requirements.ts` MUST support homogeneous `en`/`es` section headings and PDaC v0.3 artifacts.
3. **Atomic, Case-Insensitive-Safe v5.0.0 Migration**: `aisdlc migrate` v5.0.0 MUST capture an automatic backup (`TERM-085-V5-MIGRATION-BACKUP`), rename uppercase/mixed-case spec filenames to lowercase (`PRODUCT101`) using a two-step temporary rename safe on Windows/macOS case-insensitive filesystems, strip deprecated legacy `D2` fields, and normalize `FR-*`/`QR-*`/`CON-*`/`SEC-REQ-*`/`PRIV-REQ-*` artifacts to closed `v1alpha2` schemas.
4. **Zero-Drift 10-Agent, 8-Skill, Rule, and Hook Parity**: All 10 agent templates, all 8 skill references, `.agent/rules/`, `AGENTS.md`, `CLAUDE.md`, and `scripts/guard-post-edit.cjs` MUST reflect the `UC -> TERM -> LC -> SB` model, PDaC v0.3 rules, `aisdlc pdac recite`, and `verification-evidence.json`, and remain synchronized across all IDE targets via `aisdlc sync` with zero drift (`verify skills` and `agent-native-configs-drift.spec.ts` green).

## Rationale

Partial adoption of PDaC v0.3 leaves SDD promotion injecting legacy Gherkin blocks into `FR-*`, hides `TERM-*`/`LC-*`/`SB-*`/`CON-*` from dashboards and traceability matrices, breaks Windows/macOS repositories during case-only filename renames, and causes AI agents and skills to emit obsolete pre-v5 structures.
