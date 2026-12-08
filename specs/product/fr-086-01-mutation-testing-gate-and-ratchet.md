---
id: FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
type: functional-requirement
title: Blocking Mutation Testing Gate (AISDLC007) and Baseline Ratchet Engine
status: draft
derived-from:
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
verification:
  - scenario-ref: SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE
  - scenario-ref: SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007
  - scenario-ref: SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
---


## Requirement

1. **Mutation Report Parsing & Score Computation (`AISDLC007`)**:
   - `@aisdlc/core` MUST implement a deterministic mutation gate verifier identified by rule/gate ID `AISDLC007` that parses Stryker JSON mutation reports (mutant statuses: killed, survived, timeout, no coverage, compile error, ignored) and computes the aggregate mutation score.
   - When the target mutation report is missing, unreadable, or malformed JSON, `AISDLC007` MUST fail deterministically with an actionable error diagnostic (`GATE-BLOCKED`).
2. **Baseline Storage & Ratchet Comparison (`quality-baseline.json`)**:
   - `@aisdlc/core` MUST read `TERM-086-MUTATION-SCORE-BASELINE` from `quality-baseline.json` (or a custom `--baseline <path>`) alongside existing AST violation data.
   - When `ratchet_mode: true` in `quality-policy.yaml` (or `--ratchet` is enabled) and the computed mutation score is strictly below the registered baseline score, `AISDLC007` MUST return a failing/blocking verdict reporting the current score, baseline score, and delta.
   - When `--update-baseline` is requested and the run succeeds, `@aisdlc/core` MUST write the updated mutation score baseline into `quality-baseline.json` while preserving all existing AST `violations`, `totalViolations`, and top-level metadata intact.

## Rationale

Separating Stryker report parsing and ratchet enforcement in `@aisdlc/core` allows both the CLI (`aisdlc verify mutation`, `aisdlc verify all`) and CI pipelines to enforce a single deterministic `AISDLC007` quality gate without corrupting existing AST baselines.
