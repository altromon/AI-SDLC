---
id: TERM-085-V5-MIGRATION-BACKUP
type: domain-term
title: AI-SDLC v5.0.0 Migration Backup Snapshot
status: active
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

An automatic pre-mutation backup snapshot captured by `aisdlc migrate` before executing v5.0.0 repository upgrades, including two-step case-insensitive-filesystem-safe lowercase filename renaming (`PRODUCT101`), removal of deprecated legacy `D2` frontmatter/body fields, and rewriting of `FR-*`, `QR-*`, `CON-*`, `SEC-REQ-*`, and `PRIV-REQ-*` artifacts to closed `v1alpha2` schemas.

## Distinguish From

Differs from manual Git stashes or partial in-place overwrites that lack deterministic rollback recovery when a rename collision or schema validation error interrupts migration on Windows or macOS case-insensitive filesystems.

## Usage

Created automatically by `MigrationService` during `aisdlc migrate` (unless explicitly disabled) and preserved intact whenever a v5.0.0 migration step aborts or fails verification.
