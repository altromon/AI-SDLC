---
id: UC-087-POLYGLOT-MUTATION-ENGINES
type: use-case
title: Enforce Mutation Testing Gate (AISDLC007) Across Polyglot Engines with Normalized Reports and Per-Engine Ratchet
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
uses-terms:
  - TERM-087-MUTATION-ENGINE
  - TERM-087-PER-ENGINE-MUTATION-BASELINE
  - TERM-086-MUTATION-SCORE-BASELINE
---


# UC-087-POLYGLOT-MUTATION-ENGINES: Enforce Mutation Testing Gate (AISDLC007) Across Polyglot Engines with Normalized Reports and Per-Engine Ratchet

## Summary
As an ACT-HUMAN-ENGINEER
I want gate `AISDLC007` (extending `UC-086-MUTATION-TESTING-GATE-AND-RATCHET`) to auto-detect my workspace stacks and run or read the matching `TERM-087-MUTATION-ENGINE` (`stryker-js`, `stryker-net`, `pitest`, `mutmut`, `cargo-mutants`, `gremlins`), with an explicit `--engine <id>` override, deterministic normalization of every native report into one mutation report summary, and a separate ratchet per engine in `quality-baseline.json`
To enforce mutation test effectiveness on every language of a polyglot repository without one stack masking the regression of another.

## Preconditions
- `[PRE-1]` The mutation tool of each selected engine is installed and resolvable on the host (`dotnet-stryker`, Maven/Gradle PIT plugin, `mutmut`, `cargo-mutants`, `gremlins`, or `@stryker-mutator/core`) whenever `aisdlc verify mutation --run` must execute it.
- `[PRE-2]` Each selected engine produces, or the user supplies via `--report <path>`, a native report inside the workspace (Mutation Testing Elements JSON for `stryker-js` / `stryker-net`, `mutations.xml` for `pitest`, JSON/CLI results for `mutmut`, `outcomes.json` for `cargo-mutants`, JSON for `gremlins`).
- `[PRE-3]` `quality-baseline.json` is writable and may already contain the CHG-086 top-level `mutation` block (`TERM-086-MUTATION-SCORE-BASELINE`) and/or `mutation.engines.<engine>` entries (`TERM-087-PER-ENGINE-MUTATION-BASELINE`).

## Main Flow
1. `ACT-HUMAN-ENGINEER`, `ACT-AI-AGENT`, or CI executes `aisdlc verify mutation` (optionally with `--run`, `--engine <id>`, `--report <path>`, `--update-baseline`, `--ratchet`, `--json`) or `aisdlc verify all --with-mutation`.
2. `@aisdlc/core` resolves the engines to evaluate: the single `--engine <id>` when supplied, otherwise every engine whose stack is auto-detected in the workspace (`ENGINE-RESOLUTION -> REPORT-NORMALIZING`). With `--run`, each engine is executed without a shell and confined to the workspace.
3. `@aisdlc/core` normalizes each native engine report into a mutation report summary (`REPORT-NORMALIZING -> EVALUATING`).
4. `@aisdlc/core` compares each engine's score against its own `TERM-087-PER-ENGINE-MUTATION-BASELINE` (falling back to the legacy `TERM-086-MUTATION-SCORE-BASELINE` for `stryker-js`) and `min_mutation_score`; when every engine meets both thresholds, `AISDLC007` passes (`EVALUATING -> GATE-PASSED`) and the per-engine results are reported. With `--update-baseline`, each evaluated engine's baseline is persisted under `mutation.engines.<engine>` while AST violations and non-evaluated engine baselines remain intact.
5. `ACT-TECH-LEAD` reviews per-stack mutation tool availability through `aisdlc doctor`.

## Failure Conditions
- `[FAIL-1 -> BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT]` Any evaluated engine's score is strictly below its own per-engine baseline or below `min_mutation_score` under ratchet enforcement, blocking `AISDLC007` with a non-zero exit code that names the regressing engine (`GATE-BLOCKED`).
- `[FAIL-2 -> PRE-1]` The tool of a selected engine is not installed or not resolvable when `--run` must execute it, blocking `AISDLC007` with a diagnostic naming the engine and an installation remediation (`GATE-BLOCKED`).
- `[FAIL-3 -> PRE-2]` A selected engine's report is missing, unreadable, malformed, or yields out-of-range counts or score, blocking `AISDLC007` with a diagnostic naming the engine and report path (`GATE-BLOCKED`).

## Non-Functional Constraints
- **Determinism**: Normalizing the same native report MUST always yield identical summaries and verdicts.
- **No Local Tool Requirement for Tests**: Normalizers MUST be verifiable from report fixtures without any mutation tool installed.
- **Backward Compatibility**: Stryker-only workspaces with the CHG-086 `mutation` baseline MUST keep the exact CHG-086 verdicts and output.
