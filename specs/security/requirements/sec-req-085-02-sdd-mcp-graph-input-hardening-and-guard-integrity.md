---
id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
type: security-requirement
title: Canonical ID/Path Validation in SDD and MCP, Safe HTML/JSON Serialization in Dashboard Graph, and Confined Post-Edit Guard Integrity
status: draft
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
    digest: sha256:eefe0a70f9b5ebeae12532fc8f64a1dbefe48358a2478b079e833c9579444799
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:9ab42b2729ff460716ff575a6bc8cce3497bde69b7a64e62dbd841a5ec18fba0
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:03d659a567bb22632de671d062130e54b3ae3c8437b84ef30e2bdee6aa9bebc8
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:d1526b123142fff136464eec33ce70d827777d8a68777717b5bd6b971a1784e9
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:5058ddbfc438711443f98b2baaecd347cacaa38012d664ae2f487494b4c51c34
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
@SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY @security @mitigation @automated @regression
Feature: Canonical ID/Path Validation in SDD and MCP, Safe HTML/JSON Serialization in Dashboard Graph, and Confined Post-Edit Guard Integrity
  As a security engineer governing AI-SDLC
  I want SDD/MCP handlers to reject crafted artifact IDs and YAML injection, dashboard graph serialization to neutralize XSS payloads, and scripts/guard-post-edit.cjs to stay confined to the workspace and cover SB/LC edits
  So that untrusted PDaC v0.3 artifacts cannot tamper with specs, execute scripts in HTML reports, or bypass post-edit reminders

  @security @mitigation @invalid
  Scenario: Crafted artifact ID with path traversal or newline YAML injection is rejected by sdd_deposit and sdd integrate
    Given an MCP "sdd_deposit" or "sdd integrate" request containing an artifact ID with "../" or newline YAML directives
    When the handler validates and processes the request
    Then the request fails closed with a validation error
    And no file outside "specs/" is modified and no forged YAML key or fenced gherkin block is written

  @security @mitigation @invalid
  Scenario: Malicious script tag inside TERM, LC, SB, or CON metadata is neutralized in dashboard HTML/JSON output
    Given a "TERM-*", "LC-*", "SB-*", or "CON-*" specification whose title contains "</script><img src=x onerror=alert(1)>"
    When "aisdlc report dashboard" builds and serializes the Cytoscape graph
    Then the serialized HTML/JSON output escapes raw "<" and "</script>" sequences so no executable script tag is emitted

  @security @mitigation @invalid
  Scenario: Out-of-workspace path is ignored by guard-post-edit.cjs while in-workspace SB or LC edits trigger PDaC reminders
    Given a post-edit hook payload targeting "../outside.md" and a second payload targeting "specs/product/sb-085-nominal-sdd-graph-migrate-sync.md"
    When "scripts/guard-post-edit.cjs" evaluates each payload
    Then the out-of-workspace path is not read
    And the "SB-*" edit emits the reminder to run "npx aisdlc gherkin extract", "npx aisdlc pdac recite", and "npx aisdlc check --fix"
```
