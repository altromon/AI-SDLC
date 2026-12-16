---
id: TERM-095-OUTPUT-TOKEN-OPTIMIZATION
type: domain-term
title: Output Token Optimization Protocol for Agent Rules, SDD Templates, and Deterministic CLI
status: draft
defined-in: BC-AGENT-INTERFACE
---


## Definition

A cross-IDE engineering protocol spanning agent rules, SDD templates, and `@aisdlc/core` / `@aisdlc/cli` tooling that reduces agent output token volume and quality-gate retry loops through four coordinated levers: (1) a strict non-overlapping QA/Developer test boundary paired with parameterized/table-driven test matrices (`it.each` / `test.each` / `[Theory]` / `pytest.mark.parametrize`), (2) lean citation-only `specs/changes/` SDD artifacts (forbidding full implementation code blocks in `design.md`, citing `FR-*`/`SB-*`/`SEC-REQ-*` by ID, and using `patch` sizing for isolated `<=2`-file changes), (3) deterministic CLI offloading (`aisdlc gherkin extract`, `aisdlc gherkin scaffold`, `aisdlc check --fix`, pre-populated compact `aisdlc change new` skeletons, and targeted per-file `aisdlc verify quality --files <paths...>`), and (4) surgical edits (`edit_file`) plus compact tabular audit reports from `agent-auditor` and `agent-adversary`.

## Distinguish From

Differs from `TERM-066-CONTEXT-BUDGET-CONSISTENCY`, which governs *input* context hydration (`get_task_context`, `query_code_graph`, `search_specs`) before reading `process/*.md`. `TERM-095-OUTPUT-TOKEN-OPTIMIZATION` specifically targets *output* token generation during spec authoring, test scaffolding, code editing, quality-gate iteration, and transversal auditing.

## Usage

Enforced across `.agent/rules/ai-sdlc-testing.md`, `.agent/rules/ai-sdlc-specs.md`, `.agent/rules/ai-sdlc-code.md`, `.agent/agents/*.md`, `.agent/skills/*/SKILL.md`, `templates/sdd/*.template.md`, `packages/core/src/init/agent-templates.ts` (synced to `.claude/` and `.github/`), `aisdlc change new` (`sdd_change_new`), and `aisdlc verify quality --files <paths...>`.
