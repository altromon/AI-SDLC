---
id: SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007
type: structured-behaviour
title: Block Gate AISDLC007 When Mutation Score Regresses Below Baseline Under Ratchet Mode
status: draft
illustrates:
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
covers-transition:
  lifecycle: LC-086-MUTATION-GATE-LIFECYCLE
  transition: TR-BLOCK-ON-REGRESSION
given:
  - a quality-baseline.json file with a registered TERM-086-MUTATION-SCORE-BASELINE and ratchet_mode enabled in quality-policy.yaml
  - a valid Stryker JSON mutation report whose computed mutation score is lower than the registered baseline score
when: aisdlc verify mutation or aisdlc verify all evaluates gate AISDLC007
then:
  - gate AISDLC007 transitions to GATE-BLOCKED and exits with a non-zero status code
  - diagnostic output reports the current mutation score, the registered baseline score, and the negative regression delta
  - quality-baseline.json remains unchanged without lowering the registered floor
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
---


## Intent

[COVERS: FAIL-1]
Verifies that reducing the mutation score below `TERM-086-MUTATION-SCORE-BASELINE` while ratchet mode is enabled deterministically blocks gate `AISDLC007` and prevents silent quality regression.

## Boundaries

Covers `[FAIL-1 -> BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT]` on `UC-086-MUTATION-TESTING-GATE-AND-RATCHET`, `TR-BLOCK-ON-REGRESSION` (`EVALUATING -> GATE-BLOCKED`), and `FR-086-01` / `FR-086-02`.
