---
id: SB-087-NOMINAL-ENGINE-REPORT-NORMALIZATION
type: structured-behaviour
title: Normalize Each Supported Engine Native Report into a Deterministic Mutation Report Summary
status: draft
illustrates:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
covers-transition:
  lifecycle: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
  transition: TR-NORMALIZE-ENGINE-REPORTS
given:
  - a realistic native report fixture for each engine stryker-js, stryker-net, pitest, mutmut, cargo-mutants, and gremlins with known killed, survived, timeout, no coverage, compile error, and ignored mutant counts
  - no mutation tool installed on the host
when: aisdlc verify mutation --engine <id> --report <fixture> evaluates gate AISDLC007 for each engine
then:
  - each fixture normalizes into a mutation report summary whose counts and score equal the expected values for that engine
  - normalizing the same fixture twice yields byte-identical summaries
  - the gate output identifies the evaluated engine id alongside its summary
uses-terms:
  - TERM-087-MUTATION-ENGINE
---


## Intent

[COVERS: NOMINAL]
Verifies the happy path of every engine normalizer (Mutation Testing Elements JSON, `mutations.xml`, mutmut results, `outcomes.json`, gremlins JSON) from fixtures, without requiring any mutation tool to be installed.

## Boundaries

Covers `TR-NORMALIZE-ENGINE-REPORTS` (`REPORT-NORMALIZING -> EVALUATING`) on `LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE` and `FR-087-01`.
