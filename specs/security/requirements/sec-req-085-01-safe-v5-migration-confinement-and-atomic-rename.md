---
id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
type: security-requirement
title: Symlink-Safe Backup Confinement, Fail-Closed Pre-Mutation Abort, and Collision-Safe Two-Step Lowercase Renaming in aisdlc migrate v5.0.0
status: active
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
    digest: sha256:6040d61493644b4fd0e9897130fe597a246041e5f754c39be69e427e2147045a
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
    digest: sha256:1639254e55bb6f228853a81042bee7e4935b480ee2f3c3a73b4effe70f761a93
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:0531a5cddfd30d018bdb46e9876015e2d1a5cdf50f1f7e11b4b79f04cbc3f182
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
@SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME @functional @automated @regression
Feature: PDaC v0.3 Transversal Integration Across SDD, Graph, Inspector, Traceability, MCP, v5.0.0 Migration, and Agents/Skills Sync
  As an AI-SDLC human engineer or AI agent
  I want SDD integration/scaffolding and MCP tools to handle LC, SB, TERM, and CON cleanly without injecting Gherkin into FR, the artifact graph/inspector/traceability/context-packer/exporter to traverse the complete PDaC v0.3 graph, aisdlc migrate v5.0.0 to safely backup and rename legacy workspaces, and all 10 agents, 8 skills, rules, and post-edit guard to stay synced with zero drift
  So that every AI-SDLC CLI command, MCP tool, migration path, and AI agent workflow operates consistently on PDaC v0.3

  @nominal
  Scenario: SDD promotion, complete PDaC v0.3 graph and bilingual export, safe v5.0.0 migration, and zero-drift agent sync succeed end to end
    Given a PDaC v0.3 workspace with UC, TERM, LC, SB, BR, FR, QR, CON, SEC-REQ, and PRIV-REQ artifacts and a legacy v4 migration fixture
    When "sdd integrate", "sdd_deposit", "aisdlc report dashboard", "aisdlc inspect", "aisdlc verify traceability", "aisdlc context pack", "scripts/export-active-requirements.ts", "aisdlc migrate", and "aisdlc sync" execute
    Then "sdd integrate" promotes LC, SB, and TERM to "active" without injecting fenced Gherkin blocks into FR files
    And "dashboard-graph.ts", "inspector", "traceability", "task-context-packer", and bilingual active-requirements export include TERM, LC, SB, and CON nodes and edges
    And "aisdlc migrate" creates a confined ".backup/" snapshot, executes two-step lowercase renaming, strips legacy D2 fields, and rewrites artifacts to closed v1alpha2 schemas
    And "aisdlc verify skills" and "agent-native-configs-drift.spec.ts" pass with zero drift across all 10 agents, 8 skills, IDE rules, and "scripts/guard-post-edit.cjs"

  @boundary
  Scenario Outline: Transversal PDaC v0.3 subsystems enforce exact boundary contracts
    Given a fixture workspace configured with "<boundary_case>"
    When "<surface>" executes
    Then the deterministic result matches "<expected_outcome>"

    Examples:
      | boundary_case                                                              | surface                               | expected_outcome                                                               |
      | completed CHG citing FR, LC, SB, TERM, and CON                             | sdd integrate                         | promotes all cited PDaC v0.3 artifacts to active with zero Gherkin in FR       |
      | Spanish PDaC v0.3 FR with "## Requisito" and derived-from                  | scripts/export-active-requirements.ts | exports normative text with repoRoot-relative POSIX path and zero file:/// URI |
      | legacy v4 FR with uppercase filename and legacy D2 fields                  | aisdlc migrate                        | writes .backup/, performs two-step lowercase rename, emits closed v1alpha2     |
      | edit to specs/product/sb-085-nominal-sdd-graph-migrate-sync.md             | scripts/guard-post-edit.cjs           | emits reminder for gherkin extract, pdac recite, and check --fix               |

  @invalid
  Scenario: Migration backup failure or case-folding rename collision aborts fail-closed preserving backup integrity
    Given a legacy v4 workspace where backup creation fails or two distinct files fold to the same lowercase filename
    When "aisdlc migrate" executes
    Then migration transitions "LC-085-PDAC-V5-MIGRATION-LIFECYCLE" to "MIGRATION-FAILED" with a non-zero exit code
    And backup failure leaves zero files mutated while rename collision preserves the backup snapshot intact

  @security @mitigation
  Scenario: Symlink escapes in migrate v5, crafted SDD/MCP IDs, XSS payloads in dashboard graph, and out-of-workspace guard paths fail closed
    Given a symlinked target in "specs/", an MCP "sdd_deposit" payload with "../" or newline YAML injection, a TERM title containing "</script><img src=x onerror=alert(1)>", and a guard payload targeting "../outside.md"
    When each subsystem validates and processes the untrusted input
    Then symlink escapes and crafted IDs are rejected fail-closed, dashboard HTML/JSON escapes raw "<" and "</script>", and "guard-post-edit.cjs" ignores out-of-workspace paths without reading them

  @privacy @gdpr
  Scenario: Migration reports, PDaC graph/inspector/context/export outputs, MCP sdd_deposit responses, and guard diagnostics exclude host paths and PII
    Given a workspace located under "/Users/operator/repo" with Git author email "dev@example.com" and secret environment variables set
    When "aisdlc migrate --json", "aisdlc report dashboard", "aisdlc inspect", "aisdlc context pack", "scripts/export-active-requirements.ts", "sdd_deposit", and "scripts/guard-post-edit.cjs" run
    Then every emitted file path is normalized to a "repoRoot"-relative POSIX string with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets
```


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de especificación | chg-085-sdd-graph-mcp-migrate-agents |
