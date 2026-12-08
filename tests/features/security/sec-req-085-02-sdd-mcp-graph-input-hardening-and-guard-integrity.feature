# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-085-02-sdd-mcp-graph-input-hardening-and-guard-integrity.md
# ID Requerimiento: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
