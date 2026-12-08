# language: en
# Source: specs/product/sb-085-fail-2-graph-traceability-and-export-gaps.md
@SB-085-FAIL-2-GRAPH-TRACEABILITY-AND-EXPORT-GAPS @automated @regression @UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS @BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
Feature: Detect Missing TERM, LC, SB, or CON Nodes/Edges or Bilingual Export Regressions
  Scenario: Detect Missing TERM, LC, SB, or CON Nodes/Edges or Bilingual Export Regressions
    Given a workspace containing active TERM-*, LC-*, SB-*, and CON-* artifacts with homogeneous en or es headings
    When aisdlc report dashboard, aisdlc inspect, aisdlc verify traceability, aisdlc context pack, or scripts/export-active-requirements.ts runs with an unindexed artifact or broken relation
    Then traceability and graph checks report the missing or unlinked TERM-*, LC-*, SB-*, or CON-* node/edge and exit non-zero
    And bilingual active requirements export handles both en and es section headings without dropping normative requirement text
