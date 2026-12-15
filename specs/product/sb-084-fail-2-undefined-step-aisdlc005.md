---
id: SB-084-FAIL-2-UNDEFINED-STEP-AISDLC005
type: structured-behaviour
title: Block Undefined, Ambiguous, or Pending Steps Across All 5 Polyglot Languages
status: draft
illustrates:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
given:
  - a feature step that is undefined, ambiguous, or marked pending in TypeScript, Python, Go, Rust, or C#
when: aisdlc verify gherkin evaluates step bindings
then:
  - diagnostic AISDLC005 is emitted identifying the offending step and language
  - verification exits with status 1
---

## Intent

[COVERS: FAIL-2]
Verifies fail-closed enforcement of `AISDLC005` for `undefined`, `ambiguous`, and `pending` steps across all 5 polyglot scaffolding languages.

## Boundaries

Covers `[FAIL-2 -> BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT]` on `UC-084-GHERKIN-SB-LC-COMPILER`.
