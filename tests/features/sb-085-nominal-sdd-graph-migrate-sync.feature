# language: en
# Source: specs/product/sb-085-nominal-sdd-graph-migrate-sync.md
@SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC @automated @regression @UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS @BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
Feature: End-to-End PDaC v0.3 SDD Promotion, Graph/Traceability/Export, v5.0.0 Migration, and Agent/Skill Sync Succeed
  Scenario: End-to-End PDaC v0.3 SDD Promotion, Graph/Traceability/Export, v5.0.0 Migration, and Agent/Skill Sync Succeed
    Given a workspace with PDaC v0.3 UC-*, TERM-*, LC-*, SB-*, BR-*, FR-*, QR-*, and CON-* artifacts and a captured TERM-085-V5-MIGRATION-BACKUP snapshot
    And all 10 agents, 8 skills, IDE rules, and scripts/guard-post-edit.cjs updated to PDaC v0.3 conventions
    When sdd integrate, aisdlc report dashboard, aisdlc inspect, aisdlc verify traceability, aisdlc migrate, and aisdlc sync execute
    Then sdd integrate promotes LC-*, SB-*, and TERM-* to active alongside FR-*, UC-*, BR-*, QR-*, SEC-REQ-*, and PRIV-REQ-* without injecting fenced gherkin blocks into FR-* files
    And dashboard-graph.ts, inspector, traceability, task-context-packer, and bilingual export-active-requirements.ts include TERM-*, LC-*, SB-*, and CON-* nodes and edges cleanly
    And aisdlc migrate v5.0.0 completes two-step lowercase renaming, removes legacy D2 fields, rewrites artifacts to closed v1alpha2 schemas, and transitions to MIGRATED-V5
    And aisdlc verify skills and agent-native-configs-drift.spec.ts pass with zero drift across all synced IDE configurations
