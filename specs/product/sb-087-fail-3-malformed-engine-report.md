---
id: SB-087-FAIL-3-MALFORMED-ENGINE-REPORT
type: structured-behaviour
title: Fail Closed When a Selected Engine Report Is Missing, Malformed, or Out of Range
status: draft
illustrates:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
covers-transition:
  lifecycle: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
  transition: TR-FAIL-INVALID-ENGINE-REPORT
given:
  - a selected engine whose report path is nonexistent, unreadable, syntactically malformed, structurally unrecognized for that engine, or yields negative counts or a score outside 0 to 100
when: aisdlc verify mutation normalizes the engine report for gate AISDLC007
then:
  - gate AISDLC007 transitions from REPORT-NORMALIZING to GATE-BLOCKED with a non-zero exit code
  - the AISDLC007 diagnostic names the engine and the offending report path without an unhandled exception
  - no baseline is updated
uses-terms:
  - TERM-087-MUTATION-ENGINE
---


## Intent

[COVERS: FAIL-3]
Verifies that every engine normalizer fails closed on missing, malformed, or out-of-range reports.

## Boundaries

Covers `[FAIL-3 -> PRE-2]` on `UC-087-POLYGLOT-MUTATION-ENGINES`, `TR-FAIL-INVALID-ENGINE-REPORT` (`REPORT-NORMALIZING -> GATE-BLOCKED`), and `FR-087-01`.
