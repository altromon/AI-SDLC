---
id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
type: domain-lifecycle
title: PDaC v5.0.0 Workspace Migration Lifecycle
status: active
subject: TERM-085-V5-MIGRATION-BACKUP
states:
  - id: LEGACY-V4
    title: Legacy v4 Workspace
    initial: true
  - id: BACKED-UP
    title: Migration Backup Captured
  - id: MIGRATED-V5
    title: Migrated to PDaC v5.0.0
    terminal: true
  - id: MIGRATION-FAILED
    title: Migration Aborted or Failed
    terminal: true
transitions:
  - id: TR-CREATE-BACKUP
    title: Capture Automatic Pre-Migration Backup
    from:
      - LEGACY-V4
    to: BACKED-UP
    trigger: Migration backup snapshot requested
  - id: TR-APPLY-V5-MIGRATION
    title: Apply Two-Step Lowercase Rename, v1alpha2 Schema Rewrite, and Sync
    from:
      - BACKED-UP
    to: MIGRATED-V5
    trigger: Two-step lowercase rename, v1alpha2 schema rewrite, and agent sync succeed
  - id: TR-ABORT-MIGRATION
    title: Abort Migration Preserving Backup Snapshot
    from:
      - BACKED-UP
    to: MIGRATION-FAILED
    trigger: Rename collision, schema validation error, or parity check failure occurs
  - id: TR-FAIL-BACKUP
    title: Abort Before Mutation on Backup Failure
    from:
      - LEGACY-V4
    to: MIGRATION-FAILED
    trigger: Backup snapshot creation fails
---

## Purpose

Defines the deterministic state machine governing `aisdlc migrate` v5.0.0 upgrades from a legacy v4 workspace to a closed `v1alpha2` PDaC v0.3 workspace protected by an automatic backup snapshot.

## Invariants

Every non-terminal state (`LEGACY-V4`, `BACKED-UP`) has a directed path to at least one terminal state (`MIGRATED-V5` or `MIGRATION-FAILED`). No workspace may transition to `MIGRATED-V5` without first passing through `BACKED-UP` and satisfying `PRODUCT101` lowercase naming and closed `v1alpha2` schema validation.

## State Semantics

- `LEGACY-V4`: initial workspace state containing pre-v5 artifacts, uppercase filenames, or legacy `D2` fields prior to migration.
- `BACKED-UP`: intermediate state after `TERM-085-V5-MIGRATION-BACKUP` is safely written to disk and before destructive renames or schema rewrites begin.
- [MIGRATED-V5 -> NOMINAL]
- [MIGRATION-FAILED -> FAIL]

## Transition Semantics

- `TR-CREATE-BACKUP`: `LEGACY-V4 -> BACKED-UP` when `MigrationService` writes the automatic pre-migration backup snapshot.
- `TR-APPLY-V5-MIGRATION`: `BACKED-UP -> MIGRATED-V5` when two-step case-insensitive-safe lowercase renaming (`PRODUCT101`), legacy `D2` field stripping, closed `v1alpha2` schema normalization, and agent/skill sync succeed cleanly.
- `TR-ABORT-MIGRATION`: `BACKED-UP -> MIGRATION-FAILED` when any rename collision, schema validation failure, or parity check failure occurs, leaving the backup snapshot intact for recovery.
- `TR-FAIL-BACKUP`: `LEGACY-V4 -> MIGRATION-FAILED` when backup snapshot creation fails before any workspace file is mutated.

## Boundaries

Applies to all repositories upgraded with `aisdlc migrate` v5.0.0 across POSIX, Windows, and macOS filesystems.
