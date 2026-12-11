---
id: SB-087-FAIL-1-PER-ENGINE-REGRESSION
type: structured-behaviour
title: Block Gate AISDLC007 When Any Single Engine Regresses Below Its Own Baseline
status: draft
illustrates:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
covers-transition:
  lifecycle: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
  transition: TR-BLOCK-ON-ENGINE-REGRESSION
given:
  - a multi-stack workspace with per-engine baselines and ratchet enforcement enabled
  - valid reports in which one engine scores below its own baseline or below min_mutation_score while the other engines score above theirs
when: aisdlc verify mutation evaluates gate AISDLC007 for all detected engines
then:
  - gate AISDLC007 transitions to GATE-BLOCKED with a non-zero exit code
  - the diagnostic names the regressing engine with its current score, threshold, and delta
  - higher scores of the other engines do not compensate for the regressing engine
  - no baseline is updated even when --update-baseline is requested
uses-terms:
  - TERM-087-MUTATION-ENGINE
  - TERM-087-PER-ENGINE-MUTATION-BASELINE
---


## Intent

[COVERS: FAIL-1]
Verifies that the per-engine ratchet blocks on the regression of any single engine without cross-engine aggregation.

## Boundaries

Covers `[FAIL-1 -> BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT]` on `UC-087-POLYGLOT-MUTATION-ENGINES`, `TR-BLOCK-ON-ENGINE-REGRESSION` (`EVALUATING -> GATE-BLOCKED`), and `FR-087-01`.
