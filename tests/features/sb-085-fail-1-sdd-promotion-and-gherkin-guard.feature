# language: en
# Source: specs/product/sb-085-fail-1-sdd-promotion-and-gherkin-guard.md
@SB-085-FAIL-1-SDD-PROMOTION-AND-GHERKIN-GUARD @automated @regression @UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS @BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
Feature: Reject SDD Integration Gherkin Injection into FR-* or Dropped PDaC v0.3 Handoff References
  Scenario: Reject SDD Integration Gherkin Injection into FR-* or Dropped PDaC v0.3 Handoff References
    Given an active SDD change referencing LC-*, SB-*, TERM-*, CON-*, and FR-* artifacts
    When sdd integrate, sdd scaffold, or MCP sdd_deposit processes the change artifacts
    Then no fenced gherkin block is injected into any FR-* file during promotion
    And any missing LC-*, SB-*, TERM-*, or CON-* handoff reference or promotion omission fails SDD/MCP contract validation with a non-zero exit status
