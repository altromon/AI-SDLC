---
id: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
type: domain-lifecycle
title: Polyglot Mutation Engine Evaluation Lifecycle for Gate AISDLC007
status: draft
subject: TERM-087-PER-ENGINE-MUTATION-BASELINE
states:
  - id: ENGINE-RESOLUTION
    title: Resolving Mutation Engines to Evaluate
    initial: true
  - id: REPORT-NORMALIZING
    title: Normalizing Native Engine Reports
  - id: EVALUATING
    title: Evaluating Each Engine Against Its Own Baseline
  - id: GATE-PASSED
    title: Mutation Gate AISDLC007 Passed for All Engines
    terminal: true
  - id: GATE-BLOCKED
    title: Mutation Gate AISDLC007 Blocked
    terminal: true
transitions:
  - id: TR-RESOLVE-ENGINES
    title: Resolve Engines by Override or Stack Auto-Detection
    from:
      - ENGINE-RESOLUTION
    to: REPORT-NORMALIZING
    trigger: The --engine override or stack auto-detection yields engines whose reports are produced or supplied
  - id: TR-NORMALIZE-ENGINE-REPORTS
    title: Normalize Native Reports into Mutation Report Summaries
    from:
      - REPORT-NORMALIZING
    to: EVALUATING
    trigger: Every selected engine report is parsed into a valid mutation report summary
  - id: TR-PASS-PER-ENGINE-RATCHET
    title: Pass Gate AISDLC007 When Every Engine Meets Its Thresholds
    from:
      - EVALUATING
    to: GATE-PASSED
    trigger: Each engine score meets its own baseline and min_mutation_score
  - id: TR-BLOCK-ON-ENGINE-REGRESSION
    title: Block Gate AISDLC007 When Any Engine Regresses
    from:
      - EVALUATING
    to: GATE-BLOCKED
    trigger: Any engine score is below its own baseline or min_mutation_score under ratchet enforcement
  - id: TR-FAIL-ENGINE-TOOL-UNAVAILABLE
    title: Block Gate AISDLC007 When a Selected Engine Tool Is Missing
    from:
      - ENGINE-RESOLUTION
    to: GATE-BLOCKED
    trigger: The tool of a selected engine is not installed or not resolvable when --run must execute it
  - id: TR-FAIL-INVALID-ENGINE-REPORT
    title: Block Gate AISDLC007 on Missing or Malformed Engine Report
    from:
      - REPORT-NORMALIZING
    to: GATE-BLOCKED
    trigger: A selected engine report is missing, unreadable, malformed, or out of range
---

## Purpose

Defines the deterministic state machine of gate `AISDLC007` when one or more `TERM-087-MUTATION-ENGINE` engines are evaluated, from engine resolution through report normalization to a per-engine ratchet verdict against `TERM-087-PER-ENGINE-MUTATION-BASELINE`. It extends `LC-086-MUTATION-GATE-LIFECYCLE`, whose Stryker-only behaviour remains the `stryker-js` case.

## Invariants

Every non-terminal state (`ENGINE-RESOLUTION`, `REPORT-NORMALIZING`, `EVALUATING`) has a directed path to a terminal state. The gate reaches `GATE-PASSED` only when every selected engine has been resolved, normalized, and found at or above both its own baseline and `min_mutation_score`; a single failing engine forces `GATE-BLOCKED`.

## State Semantics

- `ENGINE-RESOLUTION`: initial state where the `--engine <id>` override or stack auto-detection selects engines and, with `--run`, their tools are located and executed without a shell.
- `REPORT-NORMALIZING`: intermediate state where each native engine report is parsed into a mutation report summary.
- `EVALUATING`: intermediate state where each summary is compared against its per-engine baseline (legacy `mutation` block for `stryker-js` when no engine entry exists) and `min_mutation_score`.
- [GATE-PASSED -> NOMINAL]
- [GATE-BLOCKED -> FAIL]

## Transition Semantics

- `TR-RESOLVE-ENGINES`: `ENGINE-RESOLUTION -> REPORT-NORMALIZING` when at least one engine is selected and its report is produced or supplied.
- `TR-NORMALIZE-ENGINE-REPORTS`: `REPORT-NORMALIZING -> EVALUATING` when every selected report normalizes into a valid summary.
- `TR-PASS-PER-ENGINE-RATCHET`: `EVALUATING -> GATE-PASSED` when no engine regresses; `--update-baseline` persists each evaluated engine under `mutation.engines.<engine>`.
- `TR-BLOCK-ON-ENGINE-REGRESSION`: `EVALUATING -> GATE-BLOCKED` when any engine regresses below its own baseline or `min_mutation_score`.
- `TR-FAIL-ENGINE-TOOL-UNAVAILABLE`: `ENGINE-RESOLUTION -> GATE-BLOCKED` when a selected engine tool is missing.
- `TR-FAIL-INVALID-ENGINE-REPORT`: `REPORT-NORMALIZING -> GATE-BLOCKED` when a selected engine report is missing, unreadable, malformed, or out of range.

## Boundaries

Applies to `aisdlc verify mutation`, `aisdlc verify all` evaluating `AISDLC007`, and CI runs, for all six supported engines.
