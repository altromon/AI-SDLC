---
id: UC-086-MUTATION-TESTING-GATE-AND-RATCHET
type: use-case
title: Enforce Blocking Mutation Testing Gate (AISDLC007) with Stryker, Baseline Ratchet, CLI, and CI Incremental Cache
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
  - TERM-086-INCREMENTAL-MUTATION-CACHE
---


# UC-086-MUTATION-TESTING-GATE-AND-RATCHET: Enforce Blocking Mutation Testing Gate (AISDLC007) with Stryker, Baseline Ratchet, CLI, and CI Incremental Cache

## Summary
As an ACT-HUMAN-ENGINEER
I want a blocking Mutation Testing Quality Gate (`AISDLC007`) powered by Stryker (`@stryker-mutator/core` and `@stryker-mutator/vitest-runner`) covering `packages/core`, `packages/cli`, and `packages/mcp`, with mutation score baseline persistence and ratchet enforcement in `quality-baseline.json`, a dedicated `aisdlc verify mutation` CLI command integrated into `aisdlc verify all`, audited transitive licenses in `THIRD_PARTY_NOTICES.md`, and incremental cached CI execution in `.github/workflows/ci.yml`
To ensure test suites genuinely detect regressions and mutation scores never silently decay across pull requests or releases.

## Preconditions
- `[PRE-1]` Stryker dependencies (`@stryker-mutator/core`, `@stryker-mutator/vitest-runner`) are installed in the workspace with 100% transitive license compliance against `license-policy.yaml`, `THIRD_PARTY_NOTICES.md` is updated, and `quality-baseline.json` is writable while preserving all existing AST violation entries.
- `[PRE-2]` Stryker configuration targets `packages/core`, `packages/cli`, and `packages/mcp`, and either generates a Stryker JSON mutation report or supplies an existing report path (`--report <path>`) to `aisdlc verify mutation` or `aisdlc verify all`.
- `[PRE-3]` `quality-policy.yaml` enables `ratchet_mode: true` and `.github/workflows/ci.yml` is configured to run incremental mutation testing with `TERM-086-INCREMENTAL-MUTATION-CACHE` on pull requests and full mutation runs on `main` and `release/*`.

## Main Flow
1. `ACT-HUMAN-ENGINEER`, `ACT-AI-AGENT`, or CI executes `aisdlc verify mutation` (with optional `--incremental`, `--update-baseline`, `--report <path>`, `--mutate <glob>`, `--baseline <path>`, `--ratchet`, `--json`, or `--format`) or invokes `aisdlc verify all` (evaluating `AISDLC007` automatically when a mutation report exists or when `--with-mutation` is passed).
2. `@aisdlc/core` loads or generates the Stryker JSON mutation report (`REPORT-PENDING -> EVALUATING`), computes the aggregate mutation score and mutant breakdown, and reads `TERM-086-MUTATION-SCORE-BASELINE` from `quality-baseline.json` (or `--baseline <path>`).
3. When the computed mutation score meets or exceeds the registered baseline under `ratchet_mode: true`, gate `AISDLC007` passes (`EVALUATING -> GATE-PASSED`). If `--update-baseline` is requested, `@aisdlc/core` persists the updated mutation score metadata into `quality-baseline.json` while preserving all existing AST violation records intact.
4. In CI (`.github/workflows/ci.yml`), pull requests execute Stryker in `--incremental` mode backed by `TERM-086-INCREMENTAL-MUTATION-CACHE` for fast feedback, while `main` and `release/*` branches run the full mutation suite across `packages/core`, `packages/cli`, and `packages/mcp` and enforce `AISDLC007`.

## Failure Conditions
- `[FAIL-1 -> BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT]` The computed mutation score drops below the registered `TERM-086-MUTATION-SCORE-BASELINE` while `ratchet_mode: true` (or `--ratchet`) is active, causing gate `AISDLC007` to block with a non-zero exit code (`GATE-BLOCKED`).
- `[FAIL-2 -> PRE-2]` The Stryker mutation report is missing, unreadable, or contains malformed JSON when `aisdlc verify mutation` or `aisdlc verify all --with-mutation` evaluates gate `AISDLC007`, causing deterministic rejection (`GATE-BLOCKED`).
- `[FAIL-3 -> PRE-1]` Any transitive Stryker dependency violates `license-policy.yaml` (`aisdlc verify licenses` fails), `THIRD_PARTY_NOTICES.md` is missing required attributions, or `--update-baseline` fails to persist `quality-baseline.json` safely without corrupting existing AST violations (`GATE-BLOCKED`).

## Non-Functional Constraints
- **Local Developer Speed**: `aisdlc verify all` MUST skip executing Stryker locally unless a mutation report is already present or `--with-mutation` is explicitly passed, keeping default local verification fast.
- **Baseline Integrity**: Updating `TERM-086-MUTATION-SCORE-BASELINE` in `quality-baseline.json` MUST preserve all pre-existing AST quality violations, schema keys, and deterministic formatting.
- **License Governance**: All direct and transitive packages introduced for Stryker MUST satisfy `license-policy.yaml` with zero blocked copyleft or commercial licenses.
