---
id: SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC
type: structured-behaviour
title: End-to-End PDaC v0.3 SDD Promotion, Graph/Traceability/Export, v5.0.0 Migration, and Agent/Skill Sync Succeed
status: active
illustrates:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
covers-transition:
  lifecycle: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
  transition: TR-APPLY-V5-MIGRATION
given:
  - a workspace with PDaC v0.3 UC-*, TERM-*, LC-*, SB-*, BR-*, FR-*, QR-*, and CON-* artifacts and a captured TERM-085-V5-MIGRATION-BACKUP snapshot
  - all 10 agents, 8 skills, IDE rules, and scripts/guard-post-edit.cjs updated to PDaC v0.3 conventions
when: sdd integrate, aisdlc report dashboard, aisdlc inspect, aisdlc verify traceability, aisdlc migrate, and aisdlc sync execute
then:
  - sdd integrate promotes LC-*, SB-*, and TERM-* to active alongside FR-*, UC-*, BR-*, QR-*, SEC-REQ-*, and PRIV-REQ-* without injecting fenced gherkin blocks into FR-* files
  - dashboard-graph.ts, inspector, traceability, task-context-packer, and bilingual export-active-requirements.ts include TERM-*, LC-*, SB-*, and CON-* nodes and edges cleanly
  - aisdlc migrate v5.0.0 completes two-step lowercase renaming, removes legacy D2 fields, rewrites artifacts to closed v1alpha2 schemas, and transitions to MIGRATED-V5
  - aisdlc verify skills and agent-native-configs-drift.spec.ts pass with zero drift across all synced IDE configurations
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
  - TERM-085-V5-MIGRATION-BACKUP
---


## Intent

[COVERS: NOMINAL]
Verifies end-to-end PDaC v0.3 (`v1alpha2`) integration across SDD/MCP, graph/inspector/traceability/export, safe v5.0.0 migration, and 10-agent/8-skill synchronization.

## Boundaries

Covers `TR-APPLY-V5-MIGRATION` (`BACKED-UP -> MIGRATED-V5`) on `LC-085-PDAC-V5-MIGRATION-LIFECYCLE` and nominal acceptance across `FR-085-01` through `FR-085-04`.
