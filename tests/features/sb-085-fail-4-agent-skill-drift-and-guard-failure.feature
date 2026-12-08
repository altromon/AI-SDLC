# language: en
# Source: specs/product/sb-085-fail-4-agent-skill-drift-and-guard-failure.md
@SB-085-FAIL-4-AGENT-SKILL-DRIFT-AND-GUARD-FAILURE @automated @regression @UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS @BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
Feature: Block Unsynced Agent/Skill Configs or Outdated Post-Edit Guard Directives
  Scenario: Block Unsynced Agent/Skill Configs or Outdated Post-Edit Guard Directives
    Given an IDE agent config, skill reference, rule file, or post-edit guard that has drifted from canonical PDaC v0.3 templates
    When aisdlc verify skills and agent-native-configs-drift.spec.ts execute
    Then drift verification fails with a non-zero exit status identifying the drifted agent, skill, or rule file
    And running aisdlc sync restores exact parity across all 10 agents and 8 skills
