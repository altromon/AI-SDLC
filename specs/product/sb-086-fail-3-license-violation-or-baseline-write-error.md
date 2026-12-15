---
id: SB-086-FAIL-3-LICENSE-VIOLATION-OR-BASELINE-WRITE-ERROR
type: structured-behaviour
title: Block Gate AISDLC007 on Transitive License Policy Violation or Unsafe Baseline Persistence Failure
status: draft
illustrates:
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
covers-transition:
  lifecycle: LC-086-MUTATION-GATE-LIFECYCLE
  transition: TR-FAIL-BASELINE-OR-LICENSE
given:
  - a workspace where a transitive Stryker dependency violates license-policy.yaml or quality-baseline.json cannot be written atomically during --update-baseline
when: license verification or baseline persistence runs for gate AISDLC007
then:
  - verification transitions to GATE-BLOCKED and returns a non-zero exit code
  - pre-existing AST violation records in quality-baseline.json are never partially truncated or lost on write failure
  - disallowed licenses or stale THIRD_PARTY_NOTICES.md attributions are surfaced before integration
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
---


## Intent

[COVERS: FAIL-3]
Verifies that transitive license violations against `license-policy.yaml` and failures during `--update-baseline` persistence are rejected deterministically without corrupting `quality-baseline.json`.

## Boundaries

Covers `[FAIL-3 -> PRE-1]` on `UC-086-MUTATION-TESTING-GATE-AND-RATCHET`, `TR-FAIL-BASELINE-OR-LICENSE` (`EVALUATING -> GATE-BLOCKED`), and `FR-086-03`.
