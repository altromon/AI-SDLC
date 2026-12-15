---
id: SB-087-NOMINAL-LEGACY-MUTATION-BASELINE-COMPAT
type: structured-behaviour
title: Keep CHG-086 Legacy Mutation Baseline Working as the stryker-js Baseline
status: draft
illustrates:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
covers-transition:
  lifecycle: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
  transition: TR-PASS-PER-ENGINE-RATCHET
given:
  - a Stryker-only workspace whose quality-baseline.json holds only the CHG-086 top-level mutation block without mutation.engines entries
  - a valid Stryker mutation report whose score meets the legacy baseline
when: aisdlc verify mutation evaluates gate AISDLC007 without --engine
then:
  - the stryker-js engine is ratcheted against the legacy top-level mutation baseline
  - the verdict, exit code, and existing CHG-086 output fields are identical to CHG-086 behaviour
  - a score below the legacy baseline still blocks gate AISDLC007
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
  - TERM-087-PER-ENGINE-MUTATION-BASELINE
---


## Intent

[COVERS: NOMINAL]
Verifies backward compatibility of the CHG-086 `mutation` baseline block and Stryker-only behaviour.

## Boundaries

Covers `TR-PASS-PER-ENGINE-RATCHET` (`EVALUATING -> GATE-PASSED`) on `LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE` and `FR-087-01`.
