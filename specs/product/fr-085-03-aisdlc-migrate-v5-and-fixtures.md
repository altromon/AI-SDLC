---
id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
type: functional-requirement
title: Safe AI-SDLC v5.0.0 Migration Engine with Backup, Two-Step Lowercase Rename, v1alpha2 Normalization, and Updated Test Fixtures
status: draft
derived-from:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
  - LC-085-PDAC-V5-MIGRATION-LIFECYCLE
verification:
  - scenario-ref: SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC
  - scenario-ref: SB-085-FAIL-3-MIGRATE-V5-BACKUP-AND-RENAME-FAILURE
uses-terms:
  - TERM-085-V5-MIGRATION-BACKUP
---

## Requirement

1. **Automatic Pre-Migration Backup (`packages/cli/src/commands/migrate.ts`, `packages/core/src/types/migrate.ts`, migration helpers)**:
   - `aisdlc migrate` v5.0.0 MUST create an automatic pre-mutation backup snapshot (`TERM-085-V5-MIGRATION-BACKUP`) before renaming files or rewriting artifact frontmatter, transitioning `LC-085-PDAC-V5-MIGRATION-LIFECYCLE` from `LEGACY-V4` to `BACKED-UP`.
   - If backup creation fails, migration MUST abort immediately (`TR-FAIL-BACKUP` -> `MIGRATION-FAILED`) without mutating any repository file.
2. **Two-Step Case-Insensitive-FS-Safe Lowercase Filename Renaming (`PRODUCT101`)**:
   - Uppercase or mixed-case specification filenames MUST be renamed to lowercase using a two-step temporary rename (`Original.md` -> `Original.md.<tmp>` -> `original.md`) so case-only renames succeed reliably on Windows NTFS and macOS APFS case-insensitive filesystems.
   - Any target filename collision MUST abort the migration safely (`TR-ABORT-MIGRATION` -> `MIGRATION-FAILED`) with the backup intact.
3. **Legacy `D2` Field Removal & Closed `v1alpha2` Schema Migration**:
   - `aisdlc migrate` v5.0.0 MUST strip deprecated legacy `D2` fields (e.g., legacy `gherkin`, obsolete frontmatter keys such as `verifiable-by`, `acceptance-format`, `cucumber-tags`, `version`, `derives-from` -> `derived-from`) and rewrite `FR-*`, `QR-*`, `CON-*`, `SEC-REQ-*`, and `PRIV-REQ-*` artifacts to satisfy closed `v1alpha2` JSON schemas (`additionalProperties: false`).
4. **Test Fixture Alignment (`packages/*/tests/`)**:
   - All affected unit and integration test fixtures across `packages/*/tests/` MUST be updated to conform to closed `v1alpha2` schemas and `PRODUCT101` lowercase naming.

## Rationale

Upgrading existing v4 repositories to PDaC v0.3 (`v1alpha2`) requires deterministic automation that cannot lose user data on Windows/macOS case-insensitive filesystems or leave behind legacy frontmatter keys rejected by closed schemas.
