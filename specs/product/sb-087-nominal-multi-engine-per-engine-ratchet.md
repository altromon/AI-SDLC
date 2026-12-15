---
id: SB-087-NOMINAL-MULTI-ENGINE-PER-ENGINE-RATCHET
type: structured-behaviour
title: Run All Auto-Detected Engines and Ratchet Each Engine Against Its Own Baseline
status: draft
illustrates:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
covers-transition:
  lifecycle: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
  transition: TR-PASS-PER-ENGINE-RATCHET
given:
  - a workspace in which several stacks are auto-detected, for example TypeScript and Python
  - a quality-baseline.json with mutation.engines entries for the detected engines and existing AST violations
  - valid reports for every detected engine whose scores meet their own baselines and min_mutation_score
when: aisdlc verify mutation --update-baseline is executed without --engine
then:
  - every auto-detected engine is evaluated and gate AISDLC007 transitions to GATE-PASSED with exit code 0
  - the output and JSON payload report a separate score, baseline, and verdict per engine
  - quality-baseline.json stores each evaluated engine under mutation.engines.<engine> while AST violations and baselines of non-evaluated engines remain unchanged
uses-terms:
  - TERM-087-MUTATION-ENGINE
  - TERM-087-PER-ENGINE-MUTATION-BASELINE
---


## Intent

[COVERS: NOMINAL]
Verifies multi-stack auto-detection running all detected engines and the per-engine ratchet with non-destructive per-engine baseline persistence.

## Boundaries

Covers `TR-PASS-PER-ENGINE-RATCHET` (`EVALUATING -> GATE-PASSED`) on `LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE` and `FR-087-01` / `FR-087-02`.
