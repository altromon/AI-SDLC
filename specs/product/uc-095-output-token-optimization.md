---
id: UC-095-OUTPUT-TOKEN-OPTIMIZATION
type: use-case
title: Optimize Agent Output Token Consumption Across Rules, SDD Templates, and Deterministic CLI Tooling
status: draft
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-095-OUTPUT-TOKEN-OPTIMIZATION
---


# UC-095-OUTPUT-TOKEN-OPTIMIZATION: Optimize Agent Output Token Consumption Across Rules, SDD Templates, and Deterministic CLI Tooling

## Summary
As an ACT-AI-AGENT
I want non-overlapping QA/Developer test boundaries with parameterized test matrices, lean citation-based `specs/changes/` SDD artifacts, deterministic `aisdlc` CLI scaffolding and targeted per-file quality verification (`aisdlc verify quality --files <paths...>`), and surgical edit plus compact tabular review protocols
To minimize unnecessary output token generation and quality-gate retry loops while preserving 100% traceability, test coverage, and security/quality governance.

## Preconditions
- `[PRE-1]` Target files supplied to `aisdlc verify quality --files <paths...>` reside inside the workspace root and resolve to valid analyzable source paths, and SDD changes (`specs/changes/active/<change-id>/`) cite canonical upstream IDs (`FR-*`, `SB-*`, `SEC-REQ-*`).
- `[PRE-2]` Agent rules (`.agent/rules/`, `.agent/agents/`, `.agent/skills/`), SDD templates (`templates/sdd/`), and multi-IDE templates (`packages/core/src/init/agent-templates.ts`) are synchronized via `aisdlc sync` without duplicate or conflicting directives.

## Main Flow
1. During Step 2 (SDD Design & Tasking), `ACT-AI-AGENT` runs `aisdlc change new` (or `sdd_change_new`) which deterministically pre-populates compact SDD skeletons (`proposal.md`, `spec.md`, `design.md`, `tasks.md`) and upstream citations by canonical ID instead of duplicating normative prose, while selecting the lightweight `patch` profile for isolated changes touching 2 or fewer files.
2. In `design.md`, `ACT-AI-AGENT` authors only signatures/contracts, compact diagrams, and file paths — omitting full implementation code blocks.
3. During Step 4 (Red QA), `agent-qa-engineer` offloads boilerplate generation to deterministic CLI commands (`aisdlc gherkin extract`, `aisdlc gherkin scaffold`) and authors parameterized/table-driven contract, acceptance/BDD, E2E, and UI tests (`it.each` / `test.each` / `[Theory]` / `pytest.mark.parametrize`) covering `@nominal`, `@boundary`, and `@invalid` matrices.
4. During Step 5 (Green & Refactor), `agent-developer` applies surgical edits (`edit_file`) on existing files rather than full-file rewrites (`write_file`), adds direct unit tests only for new internal helpers/modules not already covered by QA suites, and runs fast targeted `aisdlc verify quality --files <paths...>` checks (`OPTIMIZATION-PENDING -> OPTIMIZATION-VALIDATING -> OPTIMIZATION-COMPLIANT`) before executing `aisdlc check --fix` and full `verify:all`.
5. During Checkpoints 1 and 2, `agent-auditor` and `agent-adversary` emit compact tabular findings reports instead of verbose prose essays.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` A targeted quality check receives an out-of-workspace path (path traversal) or non-existent/invalid file target, or an SDD artifact/agent rule violates lean authoring and boundary constraints (duplicate directives, unscoped targets, or unreferenced prose bloat), transitioning to `OPTIMIZATION-VIOLATED` with a non-zero exit code or audit rejection and deterministic diagnostic.

## Non-Functional Constraints
- **Zero Governance Regression**: Output token reductions MUST NOT weaken any of the 12 Quality Gates, 360° traceability, AST complexity/maintainability thresholds, or mandatory test coverage.
- **Cross-IDE Parity**: All updated testing, SDD, surgical-edit, and compact-audit directives MUST stay synchronized across `.agent/`, `.claude/`, `.github/`, and `packages/core/src/init/agent-templates.ts`.
- **Workspace Confinement**: Targeted file paths passed to `aisdlc verify quality --files <paths...>` MUST be confined within the workspace root and fail closed on traversal or missing targets.
