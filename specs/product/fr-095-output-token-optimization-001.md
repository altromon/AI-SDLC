---
id: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
type: functional-requirement
title: Output Token Optimization Across QA/Dev Test Boundaries, Lean SDD Templates, Deterministic CLI Tooling, and Compact Audits
status: draft
derived-from:
  - UC-095-OUTPUT-TOKEN-OPTIMIZATION
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION
  - scenario-ref: SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
uses-terms:
  - TERM-095-OUTPUT-TOKEN-OPTIMIZATION
---


## Requirement

1. **QA <-> Dev Boundary & Parameterized Test Matrices**:
   - `.agent/rules/ai-sdlc-testing.md` and multi-IDE agent templates (`packages/core/src/init/agent-templates.ts`, synchronized via `aisdlc sync` to `.agent/`, `.claude/`, and `.github/`) MUST define a strict non-overlapping test ownership boundary: `agent-qa-engineer` owns contract, acceptance/BDD, E2E, and UI tests covering `FR-*`, `SB-*`, and `SEC-REQ-*`, while `agent-developer` avoids duplicating QA's E2E/UI/BDD suites and MUST still ensure every newly added or modified named function has a direct unit-test reference when QA's BDD/E2E suite only exercises it indirectly, preserving `quality-policy.yaml` (`require_function_unit_tests: true`).
   - Testing rules and agent templates MUST mandate table-driven / parameterized tests (`it.each` / `test.each` / `[Theory]` / `pytest.mark.parametrize`) for `@nominal`, `@boundary`, and `@invalid` matrices.
   - Duplicate or redundant directives in `agent-developer.md` (and its template source in `packages/core/src/init/agent-templates.ts`) MUST be removed.

2. **Lean `specs/changes/` SDD Artifacts & Lightweight Change Sizing**:
   - SDD rules (`.agent/rules/ai-sdlc-specs.md`), templates (`templates/sdd/`), and agent prompts MUST forbid full implementation code blocks inside `design.md`, restricting `design.md` to signatures/contracts, compact diagrams, and target file paths.
   - `proposal.md`, `spec.md`, and `tasks.md` MUST cite upstream `FR-*`, `SB-*`, and `SEC-REQ-*` artifacts by canonical ID instead of copying full normative prose.
   - SDD rules and templates MUST document lightweight `patch` profile sizing for isolated changes touching `<= 2` files.

3. **Deterministic CLI Offload (`aisdlc`) & Targeted Quality Verification**:
   - Agent skills and rules MUST mandate deterministic CLI commands (`aisdlc gherkin extract`, `aisdlc gherkin scaffold`, `aisdlc check --fix`) rather than hand-authoring boilerplate or manual citation digests.
   - `sdd_change_new` (`aisdlc change new`) MUST deterministically pre-populate compact SDD skeletons (`proposal.md`, `spec.md`, `design.md`, `tasks.md`) with canonical upstream citations when provided.
   - `aisdlc verify quality` (in `@aisdlc/core` and `@aisdlc/cli`) MUST support targeted per-file quality verification via `--files <paths...>` so `agent-developer` can run fast per-file AST complexity/maintainability checks before full `verify:all` (full CI `verify:all` / `verify:quality` MUST never pass `--files`). Supplied file paths MUST be confined within the workspace root and fail closed with a non-zero exit code and deterministic diagnostic on path traversal, empty target lists, unsupported extensions, missing/non-file targets, or any attempt to combine `--files` with `--update-baseline` (`TARGETED_BASELINE_UPDATE_FORBIDDEN`, zero writes to `quality-baseline.json`).

4. **Surgical Edits & Compact Transversal Audit Reports**:
   - Code and developer rules (`.agent/rules/ai-sdlc-code.md`, `agent-developer.md`, and multi-IDE templates) MUST mandate surgical edits (`edit_file`) on existing files rather than full-file rewrites (`write_file`), combined with fast per-file `aisdlc verify quality --files <paths...>` checks during implementation to eliminate full-suite retry loops.
   - `agent-auditor` and `agent-adversary` prompts and templates MUST mandate compact tabular findings reports (Severity, Location/Artifact, Rule/CVSS, Concise Fix) instead of verbose narrative essays.

## Rationale

Reducing redundant test authoring, duplicated prose in SDD change files, manual boilerplate generation, full-file rewrites, and verbose audit essays lowers agent output token consumption and quality-gate retry loops while preserving 100% traceability, AST quality enforcement, and security/privacy governance.
