# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-085-01-safe-v5-migration-confinement-and-atomic-rename.md
# ID Requerimiento: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME @security @mitigation @automated @regression
Feature: Symlink-Safe Backup Confinement, Fail-Closed Pre-Mutation Abort, and Collision-Safe Two-Step Lowercase Renaming
  As a security engineer governing AI-SDLC
  I want aisdlc migrate v5.0.0 to confine all backup and rename operations to repoRoot, reject symlinks, abort before mutation on backup failure, and guard against two-step rename collisions
  So that legacy workspace upgrades cannot escape the repository, tamper with .git/, or corrupt specifications

  @security @mitigation @invalid
  Scenario: Symlink or path traversal target inside specs or backup destination fails closed
    Given a legacy workspace containing a symlink under "specs/" or a backup path pointing outside "repoRoot" or into ".git/"
    When "aisdlc migrate" executes the v5.0.0 migration pipeline
    Then execution fails closed with a non-zero exit status
    And zero files outside "repoRoot" or inside ".git/" are read, renamed, or modified

  @security @mitigation @invalid
  Scenario: Backup creation failure aborts migration before any rename or frontmatter rewrite
    Given a legacy v4 workspace where creating "TERM-085-V5-MIGRATION-BACKUP" fails
    When "aisdlc migrate" executes
    Then migration transitions "LC-085-PDAC-V5-MIGRATION-LIFECYCLE" via "TR-FAIL-BACKUP" to "MIGRATION-FAILED" with a non-zero exit status
    And zero specification files are renamed or rewritten

  @security @mitigation @invalid
  Scenario: Case-folding filename collision during two-step lowercase renaming aborts without overwriting data
    Given a legacy workspace containing two distinct specification files that fold to the same lowercase filename
    When "aisdlc migrate" executes the two-step lowercase rename
    Then migration detects the collision, aborts via "TR-ABORT-MIGRATION" to "MIGRATION-FAILED" with a non-zero exit status
    And neither file is silently overwritten and "TERM-085-V5-MIGRATION-BACKUP" remains intact
