# language: en
# Source: specs/product/sb-085-fail-3-migrate-v5-backup-and-rename-failure.md
@SB-085-FAIL-3-MIGRATE-V5-BACKUP-AND-RENAME-FAILURE @automated @regression @UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS @BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
Feature: Abort v5.0.0 Migration Safely on Backup Failure, Case-Insensitive Rename Collision, or Invalid v1alpha2 Output
  Scenario: Abort v5.0.0 Migration Safely on Backup Failure, Case-Insensitive Rename Collision, or Invalid v1alpha2 Output
    Given a legacy v4 workspace with a filename collision during two-step lowercase renaming or an unmigratable legacy frontmatter artifact after backup creation
    When aisdlc migrate executes the v5.0.0 upgrade pipeline
    Then migration transitions LC-085-PDAC-V5-MIGRATION-LIFECYCLE to MIGRATION-FAILED and exits with a non-zero status
    And the automatic TERM-085-V5-MIGRATION-BACKUP snapshot remains intact on disk for deterministic recovery
