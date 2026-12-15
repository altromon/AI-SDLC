---
id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
type: security-requirement
title: Canonical ID/Path Validation in SDD and MCP, Safe HTML/JSON Serialization in Dashboard Graph, and Confined Post-Edit Guard Integrity
status: active
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-085-02-SDD-MCP-GRAPH-INJECTION-AND-GUARD-BYPASS
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.2
  - OWASP-ASVS-V5.3
  - OWASP-ASVS-V12.3
  - CWE-22-Path-Traversal
  - CWE-74-Injection
  - CWE-79-Cross-Site-Scripting
  - CWE-693-Protection-Mechanism-Failure
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@sdd-mcp-graph-hardening'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
verification:
  - scenario-ref: SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC
  - scenario-ref: SB-085-FAIL-1-SDD-PROMOTION-AND-GHERKIN-GUARD
  - scenario-ref: SB-085-FAIL-2-GRAPH-TRACEABILITY-AND-EXPORT-GAPS
  - scenario-ref: SB-085-FAIL-4-AGENT-SKILL-DRIFT-AND-GUARD-FAILURE
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---


<!--
citations:
  - id: ABUSE-085-02-SDD-MCP-GRAPH-INJECTION-AND-GUARD-BYPASS
    digest: sha256:1e52082437f2ab78dc2c514d882caa643fbef4f1a4340cfe0dafbeea129f4ba3
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:7477bd4e2a91a43ab1047553c3617a22a0889a2ca732ad4962751dfebdce04d6
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:f13356f78f861c42dae51b6a8cbe752de021a92fbb4aeb9cd1876a64f520ab87
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:787b69936f58589fd67dd8bc78adfa64d1d680733ce9d0b9c043677fe4f41618
-->

# SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY: Canonical ID/Path Validation in SDD and MCP, Safe HTML/JSON Serialization in Dashboard Graph, and Confined Post-Edit Guard Integrity

## 1. Technical Control Statement
All PDaC v0.3 (`LC-*`, `SB-*`, `TERM-*`, `CON-*`) input paths across SDD, MCP, dashboard graph rendering, and post-edit hooks MUST enforce strict input validation, safe serialization, and workspace confinement:
1. **Strict Artifact ID, Path Confinement, and Safe YAML Serialization in SDD/MCP (`CWE-22`, `CWE-74`, `CWE-94`)**: `sdd_deposit` (`packages/mcp/src/tools/lifecycle.ts`), `scaffold.ts`, and `integration.ts` MUST validate all `LC-*`, `SB-*`, `TERM-*`, and `CON-*` identifiers against canonical uppercase patterns (`^(LC|SB|TERM|CON)-[A-Z0-9]+(-[A-Z0-9]+)*$`), reject `..` segments, path separators, control characters, and symlinks outside `repoRoot`/`specs/`, serialize handoff/frontmatter payloads using safe YAML serialization (`JSON_SCHEMA`/safe dump without raw string interpolation), and never inject fenced Gherkin blocks into `FR-*` files.
2. **XSS-Safe HTML/JSON Serialization and Plain-Object Guards in `dashboard-graph.ts` (`CWE-79`, `CWE-116`, `CWE-1321`)**: `dashboard-graph.ts` and the HTML dashboard reporter MUST parse YAML frontmatter safely, ignore dangerous object keys (`__proto__`, `constructor`, `prototype`) when indexing `TERM-*`, `LC-*`, `SB-*`, and `CON-*` nodes/edges, and neutralize `<`, `>`, `&`, and `</script>` sequences (e.g., Unicode/HTML escaping) when embedding serialized Cytoscape graph JSON or labels into HTML reports.
3. **Workspace-Confined, PDaC v0.3-Aware Post-Edit Guard (`CWE-22`, `CWE-693`)**: `scripts/guard-post-edit.cjs` MUST normalize and confine `tool_input.Path` strictly inside `process.cwd()` (rejecting `..` traversal and symlinks resolving outside the workspace before reading any file) and MUST detect edits to `SB-*` and `LC-*` specifications (as well as legacy Gherkin specs and `tests/features/*.feature`) to emit deterministic `aisdlc gherkin extract`, `aisdlc pdac recite`, and `aisdlc check --fix` reminders.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-085-02-SDD-MCP-GRAPH-INJECTION-AND-GUARD-BYPASS`, `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`, `FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2`, `FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT`, `FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY @functional @automated @regression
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
