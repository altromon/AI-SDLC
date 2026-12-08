---
id: SB-085-FAIL-4-AGENT-SKILL-DRIFT-AND-GUARD-FAILURE
type: structured-behaviour
title: Block Unsynced Agent/Skill Configs or Outdated Post-Edit Guard Directives
status: active
illustrates:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
given:
  - an IDE agent config, skill reference, rule file, or post-edit guard that has drifted from canonical PDaC v0.3 templates
when: aisdlc verify skills and agent-native-configs-drift.spec.ts execute
then:
  - drift verification fails with a non-zero exit status identifying the drifted agent, skill, or rule file
  - running aisdlc sync restores exact parity across all 10 agents and 8 skills
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---


## Intent

[COVERS: FAIL-4]
Verifies that any drift across the 10 agents, 8 skills, IDE rules, `AGENTS.md`/`CLAUDE.md`, or `scripts/guard-post-edit.cjs` is caught by `verify skills` and `agent-native-configs-drift.spec.ts`.

## Boundaries

Covers `[FAIL-4 -> PRE-4]` on `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS` and `FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC`.
