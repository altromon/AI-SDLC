---
id: SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT
type: structured-behaviour
title: Block Gate AISDLC007 When Stryker Mutation Report Is Missing or Malformed JSON
status: draft
illustrates:
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
covers-transition:
  lifecycle: LC-086-MUTATION-GATE-LIFECYCLE
  transition: TR-FAIL-MISSING-OR-INVALID-REPORT
given:
  - a CLI invocation of aisdlc verify mutation --report <path> pointing to a nonexistent file or malformed JSON payload
when: gate AISDLC007 attempts to load and parse the Stryker mutation report
then:
  - gate AISDLC007 transitions directly from REPORT-PENDING to GATE-BLOCKED with a non-zero exit status
  - diagnostic output identifies the missing or invalid report path without crashing with an unhandled exception
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
---


## Intent

[COVERS: FAIL-2]
Verifies that gate `AISDLC007` fails closed whenever the expected Stryker JSON mutation report is missing, unreadable, or malformed.

## Boundaries

Covers `[FAIL-2 -> PRE-2]` on `UC-086-MUTATION-TESTING-GATE-AND-RATCHET`, `TR-FAIL-MISSING-OR-INVALID-REPORT` (`REPORT-PENDING -> GATE-BLOCKED`), and `FR-086-01` / `FR-086-02`.
