---
id: SPEC-CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
type: delivery-spec
change-id: CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
title: "Delivery Specification: PDaC v0.3 Integration Across SDD, Graph, Inspector, Traceability, MCP, v5.0.0 Migration, and Agent/Skill Ecosystem"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS"
status: draft
profile: major
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS"
  - "@automated"
  - "@regression"
pdac-scope: cited
citations:
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:9ab42b2729ff460716ff575a6bc8cce3497bde69b7a64e62dbd841a5ec18fba0
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:03d659a567bb22632de671d062130e54b3ae3c8437b84ef30e2bdee6aa9bebc8
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:d1526b123142fff136464eec33ce70d827777d8a68777717b5bd6b971a1784e9
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:552c89eff8d763e8b9092e80737b0b348fe7dc73f00587dda51bbb895aa727be
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:5058ddbfc438711443f98b2baaecd347cacaa38012d664ae2f487494b4c51c34
  - id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
    digest: sha256:f7d25a667ca75de9864bd2f278033a881ed3c3d61116fb283a375e1c63c1e67b
  - id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
    digest: sha256:54610e5c1c9e6e862d71dccbc6ae795e9f8a47f3078f88b8fe1e696a84e20aaa
  - id: PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
    digest: sha256:48adcb8700dbe08dec4b631698b61686c5f982f5474780c36383b0d71348ebca
---

# Delivery Specification: CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS

## 1. End-to-End Delivery Acceptance Scenarios (BDD Gherkin)

```gherkin
@CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS @functional @automated @regression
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
