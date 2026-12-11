---
id: LC-086-MUTATION-GATE-LIFECYCLE
type: domain-lifecycle
title: Mutation Testing Gate (AISDLC007) Evaluation Lifecycle
status: draft
subject: TERM-086-MUTATION-SCORE-BASELINE
states:
  - id: REPORT-PENDING
    title: Mutation Report Pending
    initial: true
  - id: EVALUATING
    title: Evaluating Mutation Score Against Baseline Ratchet
  - id: GATE-PASSED
    title: Mutation Gate AISDLC007 Passed
    terminal: true
  - id: GATE-BLOCKED
    title: Mutation Gate AISDLC007 Blocked
    terminal: true
transitions:
  - id: TR-LOAD-MUTATION-REPORT
    title: Load and Parse Stryker Mutation Report
    from:
      - REPORT-PENDING
    to: EVALUATING
    trigger: Stryker JSON mutation report is generated or loaded from disk
  - id: TR-PASS-MUTATION-GATE
    title: Pass Gate AISDLC007 and Optionally Persist Updated Baseline
    from:
      - EVALUATING
    to: GATE-PASSED
    trigger: Computed mutation score meets or exceeds registered baseline under ratchet policy
  - id: TR-BLOCK-ON-REGRESSION
    title: Block Gate AISDLC007 on Mutation Score Regression
    from:
      - EVALUATING
    to: GATE-BLOCKED
    trigger: Computed mutation score falls below registered baseline under ratchet mode
  - id: TR-FAIL-MISSING-OR-INVALID-REPORT
    title: Block Gate AISDLC007 on Missing or Malformed Report
    from:
      - REPORT-PENDING
    to: GATE-BLOCKED
    trigger: Mutation report file is missing, unreadable, or contains invalid Stryker JSON
  - id: TR-FAIL-BASELINE-OR-LICENSE
    title: Block Gate AISDLC007 on License Policy Violation or Baseline Write Failure
    from:
      - EVALUATING
    to: GATE-BLOCKED
    trigger: Transitive license audit fails policy or baseline persistence fails
---

## Purpose

Defines the deterministic state machine governing gate `AISDLC007` from Stryker mutation report acquisition through ratchet evaluation against `TERM-086-MUTATION-SCORE-BASELINE` to a final pass or block verdict.

## Invariants

Every non-terminal state (`REPORT-PENDING`, `EVALUATING`) has a directed path to at least one terminal state (`GATE-PASSED` or `GATE-BLOCKED`). No evaluation may transition to `GATE-PASSED` without first parsing a valid Stryker report (`EVALUATING`) and verifying that the mutation score does not regress below `TERM-086-MUTATION-SCORE-BASELINE`.

## State Semantics

- `REPORT-PENDING`: initial state before a Stryker JSON mutation report is produced or read from `--report <path>`.
- `EVALUATING`: intermediate state where mutant counts and aggregate mutation score are parsed and compared against `TERM-086-MUTATION-SCORE-BASELINE` and `quality-policy.yaml` ratchet rules.
- [GATE-PASSED -> NOMINAL]
- [GATE-BLOCKED -> FAIL]

## Transition Semantics

- `TR-LOAD-MUTATION-REPORT`: `REPORT-PENDING -> EVALUATING` when a valid Stryker JSON mutation report is loaded and parsed.
- `TR-PASS-MUTATION-GATE`: `EVALUATING -> GATE-PASSED` when the mutation score meets or exceeds the registered baseline (and any requested `--update-baseline` write preserves existing AST violations in `quality-baseline.json`).
- `TR-BLOCK-ON-REGRESSION`: `EVALUATING -> GATE-BLOCKED` when the mutation score is lower than `TERM-086-MUTATION-SCORE-BASELINE` while ratchet enforcement is enabled.
- `TR-FAIL-MISSING-OR-INVALID-REPORT`: `REPORT-PENDING -> GATE-BLOCKED` when the report path does not exist, cannot be read, or fails Stryker JSON schema parsing.
- `TR-FAIL-BASELINE-OR-LICENSE`: `EVALUATING -> GATE-BLOCKED` when transitive Stryker dependencies violate `license-policy.yaml` or writing the updated baseline fails.

## Boundaries

Applies to all local CLI invocations (`aisdlc verify mutation`, `aisdlc verify all`) and CI pipeline runs (`.github/workflows/ci.yml`) evaluating gate `AISDLC007`.
