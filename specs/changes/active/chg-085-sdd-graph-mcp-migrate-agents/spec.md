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
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:7477bd4e2a91a43ab1047553c3617a22a0889a2ca732ad4962751dfebdce04d6
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:f13356f78f861c42dae51b6a8cbe752de021a92fbb4aeb9cd1876a64f520ab87
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:0531a5cddfd30d018bdb46e9876015e2d1a5cdf50f1f7e11b4b79f04cbc3f182
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:787b69936f58589fd67dd8bc78adfa64d1d680733ce9d0b9c043677fe4f41618
  - id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
    digest: sha256:f76f82027c2e2476e3743583e9881724bbc0a93d5e72203355415770ca4bf9e8
  - id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
    digest: sha256:f4e663bd985b965ed1bf061c1564440fc8674839b6a273c0443e003d4436281e
  - id: PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
    digest: sha256:9808f2e89e52f8a71f7f1089f2270ea9bb1eebc8e678621e5bb83b4108201a4f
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
