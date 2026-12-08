---
id: SB-085-FAIL-3-MIGRATE-V5-BACKUP-AND-RENAME-FAILURE
type: structured-behaviour
title: Abort v5.0.0 Migration Safely on Backup Failure, Case-Insensitive Rename Collision, or Invalid v1alpha2 Output
status: active
illustrates:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
covers-transition:
  lifecycle: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
  transition: TR-ABORT-MIGRATION
given:
  - a legacy v4 workspace with a filename collision during two-step lowercase renaming or an unmigratable legacy frontmatter artifact after backup creation
when: aisdlc migrate executes the v5.0.0 upgrade pipeline
then:
  - migration transitions LC-085-PDAC-V5-MIGRATION-LIFECYCLE to MIGRATION-FAILED and exits with a non-zero status
  - the automatic TERM-085-V5-MIGRATION-BACKUP snapshot remains intact on disk for deterministic recovery
uses-terms:
  - TERM-085-V5-MIGRATION-BACKUP
---


## Intent

[COVERS: FAIL-3]
Verifies that `aisdlc migrate` v5.0.0 aborts safely on backup errors, case-insensitive rename collisions, residual legacy `D2` fields, or closed `v1alpha2` schema violations while preserving the backup snapshot.

## Boundaries

Covers `[FAIL-3 -> BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT]` on `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`, `TR-ABORT-MIGRATION` (`BACKED-UP -> MIGRATION-FAILED`) on `LC-085-PDAC-V5-MIGRATION-LIFECYCLE`, and `FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES`.
