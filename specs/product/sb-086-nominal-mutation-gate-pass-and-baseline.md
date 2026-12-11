---
id: SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE
type: structured-behaviour
title: Mutation Testing Gate AISDLC007 Passes Ratchet Evaluation, Updates Baseline Safely, and Runs Cached in CI
status: draft
illustrates:
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
covers-transition:
  lifecycle: LC-086-MUTATION-GATE-LIFECYCLE
  transition: TR-PASS-MUTATION-GATE
given:
  - a workspace configured with Stryker vitest-runner covering packages/core, packages/cli, and packages/mcp with compliant transitive licenses
  - a quality-baseline.json file containing existing AST violations and a registered TERM-086-MUTATION-SCORE-BASELINE with ratchet_mode enabled in quality-policy.yaml
  - a valid Stryker JSON mutation report whose computed mutation score meets or exceeds the registered baseline
when: aisdlc verify mutation or aisdlc verify all evaluates gate AISDLC007
then:
  - gate AISDLC007 parses the Stryker mutation report, computes the aggregate mutation score, and transitions to GATE-PASSED with exit code 0
  - running with --update-baseline persists the new mutation score in quality-baseline.json while preserving all existing AST violation entries intact
  - aisdlc verify all evaluates AISDLC007 automatically when a mutation report exists or --with-mutation is passed and skips Stryker locally otherwise
  - CI pull request runs use --incremental with TERM-086-INCREMENTAL-MUTATION-CACHE while main and release/* execute full mutation runs
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
  - TERM-086-INCREMENTAL-MUTATION-CACHE
---


## Intent

[COVERS: NOMINAL]
Verifies end-to-end passing execution of gate `AISDLC007` across report parsing, ratchet comparison, non-destructive `--update-baseline` persistence, conditional `verify all` integration, and incremental/full CI execution.

## Boundaries

Covers `TR-PASS-MUTATION-GATE` (`EVALUATING -> GATE-PASSED`) on `LC-086-MUTATION-GATE-LIFECYCLE` and nominal acceptance across `FR-086-01`, `FR-086-02`, and `FR-086-03`.
