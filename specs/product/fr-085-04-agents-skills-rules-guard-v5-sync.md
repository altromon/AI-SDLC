---
id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
type: functional-requirement
title: PDaC v0.3 Alignment of All 10 Agents, 8 Skills, IDE Rules, Post-Edit Guard, and Zero-Drift Sync
status: active
derived-from:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
verification:
  - scenario-ref: SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC
  - scenario-ref: SB-085-FAIL-4-AGENT-SKILL-DRIFT-AND-GUARD-FAILURE
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---


## Requirement

1. **All 10 Agent Templates (`packages/core/src/init/agent-templates.ts`)**:
   - All 10 canonical specialist agents MUST be updated to operate on the PDaC v0.3 `UC -> TERM -> LC -> SB` model, closed `v1alpha2` schemas, `aisdlc pdac recite`, and `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`), removing obsolete instructions to embed fenced Gherkin blocks inside `FR-*`.
2. **All 8 Skill References (`packages/core/src/init/skill-references.ts`)**:
   - All 8 canonical skills MUST reflect PDaC v0.3 workflows (`UC -> TERM -> LC -> SB`, `aisdlc pdac recite`, `verification-evidence.json`, `aisdlc migrate` v5.0.0) and pass `aisdlc verify skills` with zero errors.
3. **IDE Rules, Root Directives & Post-Edit Guard (`.agent/rules/`, `AGENTS.md`, `CLAUDE.md`, `scripts/guard-post-edit.cjs`)**:
   - `.agent/rules/` (`ai-sdlc-specs.md`, `ai-sdlc-testing.md`, `ai-sdlc-code.md`), `AGENTS.md`, and `CLAUDE.md` MUST document the PDaC v0.3 artifact model, `aisdlc pdac recite`, and `verification-evidence.json`.
   - `scripts/guard-post-edit.cjs` MUST detect edits to PDaC v0.3 `SB-*` and `LC-*` specs (as well as legacy Gherkin specs) and remind agents to run `npx aisdlc gherkin extract`, `npx aisdlc pdac recite`, and `npx aisdlc check --fix`.
4. **IDE Config Synchronization (`aisdlc sync`)**:
   - All native IDE agent and skill configurations MUST be synchronized via `aisdlc sync` so `aisdlc verify skills` and `agent-native-configs-drift.spec.ts` pass green with zero drift.

## Rationale

AI agents and IDE hooks follow their canonical templates and rules verbatim; keeping all 10 agents, 8 skills, rule files, and post-edit guards synchronized with PDaC v0.3 prevents agents from regressing to pre-v5 Gherkin-in-FR workflows.
