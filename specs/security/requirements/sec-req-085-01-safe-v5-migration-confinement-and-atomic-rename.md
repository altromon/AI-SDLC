---
id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
type: security-requirement
title: Symlink-Safe Backup Confinement, Fail-Closed Pre-Mutation Abort, and Collision-Safe Two-Step Lowercase Renaming in aisdlc migrate v5.0.0
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: data-protection
mitigates-abuse-case:
  - ABUSE-085-01-MIGRATE-V5-SYMLINK-TRAVERSAL-AND-BACKUP-CORRUPTION
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V12.1
  - OWASP-ASVS-V12.3
  - CWE-22-Path-Traversal
  - CWE-59-Improper-Link-Resolution
  - CWE-362-Race-Condition
  - CWE-755-Improper-Handling-of-Exceptional-Conditions
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@migrate-v5-hardening'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - LC-085-PDAC-V5-MIGRATION-LIFECYCLE
verification:
  - scenario-ref: SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC
  - scenario-ref: SB-085-FAIL-3-MIGRATE-V5-BACKUP-AND-RENAME-FAILURE
uses-terms:
  - TERM-085-V5-MIGRATION-BACKUP
---

<!--
citations:
  - id: ABUSE-085-01-MIGRATE-V5-SYMLINK-TRAVERSAL-AND-BACKUP-CORRUPTION
    digest: sha256:a695304c12bf4d91bd2d879c247581453f347f683c65d02f0a34fbd38f800bda
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:9ab42b2729ff460716ff575a6bc8cce3497bde69b7a64e62dbd841a5ec18fba0
  - id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
    digest: sha256:1639254e55bb6f228853a81042bee7e4935b480ee2f3c3a73b4effe70f761a93
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:37f5c410075572bf9980244541cb00920e49e0bda27b8cfdfaa354739b4b75c8
-->

# SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME: Symlink-Safe Backup Confinement, Fail-Closed Pre-Mutation Abort, and Collision-Safe Two-Step Lowercase Renaming in aisdlc migrate v5.0.0

## 1. Technical Control Statement
`aisdlc migrate` v5.0.0 (`packages/cli/src/commands/migrate.ts`, `MigrationService`, and migration filesystem helpers) MUST enforce fail-closed filesystem confinement, backup integrity, and collision-safe two-step renaming:
1. **Canonical `repoRoot` Confinement & Symlink/Junction Rejection (`CWE-22`, `CWE-59`)**: Before copying files into `TERM-085-V5-MIGRATION-BACKUP`, renaming specification files, or rewriting `v1alpha2` frontmatter, every source path, destination path, and existing ancestor directory MUST be validated with `lstatSync` and `realpathSync` to reject `..` traversal, symbolic links, Windows NTFS junctions, targets escaping `repoRoot`, and any path resolving inside `.git/`.
2. **Fail-Closed Pre-Mutation Backup Gate (`CWE-755`)**: `aisdlc migrate` v5.0.0 MUST complete and verify creation of `TERM-085-V5-MIGRATION-BACKUP` inside the confined workspace before mutating or renaming any repository file. If backup creation fails for any reason, migration MUST immediately transition `LC-085-PDAC-V5-MIGRATION-LIFECYCLE` via `TR-FAIL-BACKUP` to `MIGRATION-FAILED` and exit non-zero with zero workspace mutations.
3. **Collision-Safe & Atomic Two-Step Lowercase Renaming (`CWE-362`, `CWE-367`)**: Every uppercase or mixed-case specification filename rename (`PRODUCT101`) MUST pre-check for distinct case-folding collisions (where two different files map to the same lowercase path), use a unique collision-checked temporary name (`Original.md.<unique-tmp>`) in the same directory for the two-step rename (`Original.md -> Original.md.<unique-tmp> -> original.md`), clean up or roll back any intermediate `.tmp` file on failure, and abort via `TR-ABORT-MIGRATION` (`MIGRATION-FAILED`) with `TERM-085-V5-MIGRATION-BACKUP` preserved intact.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-085-01-MIGRATE-V5-SYMLINK-TRAVERSAL-AND-BACKUP-CORRUPTION`, `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`, `LC-085-PDAC-V5-MIGRATION-LIFECYCLE`, `FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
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
```
