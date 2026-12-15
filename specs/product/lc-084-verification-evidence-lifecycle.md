---
id: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
type: domain-lifecycle
title: BDD Verification Evidence Lifecycle
status: active
subject: TERM-084-VERIFICATION-EVIDENCE
states:
  - id: PENDING
    title: Pending Verification
    initial: true
  - id: EMITTED
    title: Evidence Emitted
  - id: VERIFIED
    title: Evidence Verified
    terminal: true
  - id: STALE-OR-INVALID
    title: Evidence Stale or Invalid
    terminal: true
transitions:
  - id: TR-EMIT
    title: Emit Verification Evidence
    from:
      - PENDING
    to: EMITTED
    trigger: BDD suite execution completes
  - id: TR-VERIFY
    title: Verify Evidence Freshness and Schema
    from:
      - EMITTED
    to: VERIFIED
    trigger: Evidence passes schema and digest checks
  - id: TR-REJECT-EVIDENCE
    title: Reject Stale or Malformed Evidence
    from:
      - EMITTED
    to: STALE-OR-INVALID
    trigger: Evidence digest stale or schema invalid
  - id: TR-MISSING-EVIDENCE
    title: Reject Missing Evidence
    from:
      - PENDING
    to: STALE-OR-INVALID
    trigger: Verification requested without evidence file
---

## Purpose

Defines the deterministic lifecycle of `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`) from BDD test execution through `verify testing` and `verify pdac` gate evaluation.

## Invariants

Every non-terminal state (`PENDING`, `EMITTED`) has a directed path to at least one terminal state (`VERIFIED` or `STALE-OR-INVALID`). No evidence record may reach `VERIFIED` if any cited artifact digest is stale (`AISDLC006`) or fails `PRODUCT080`–`PRODUCT081`.

## State Semantics

- `PENDING`: initial state before `bdd-runner.ts` emits `reports/verification-evidence.json`.
- `EMITTED`: intermediate state where `reports/verification-evidence.json` exists on disk awaiting schema and citation freshness validation.
- [VERIFIED -> NOMINAL]
- [STALE-OR-INVALID -> FAIL]

## Transition Semantics

- `TR-EMIT`: `PENDING -> EMITTED` when `bdd-runner.ts` writes `reports/verification-evidence.json`.
- `TR-VERIFY`: `EMITTED -> VERIFIED` when `verify testing` confirms valid `pdac-verification-evidence/v1alpha1` schema (`PRODUCT080`–`PRODUCT081`), passing outcomes, and fresh raw-LF SHA-256 citations (`AISDLC006`).
- `TR-REJECT-EVIDENCE`: `EMITTED -> STALE-OR-INVALID` when `verify testing` detects stale citation digests (`AISDLC006`), schema/target violations (`PRODUCT080`–`PRODUCT081`), or failing/inconclusive outcomes.
- `TR-MISSING-EVIDENCE`: `PENDING -> STALE-OR-INVALID` when `verify testing` executes without a valid `reports/verification-evidence.json` (`AISDLC006`).

## Boundaries

Applies to all repositories executing deterministic BDD verification via `bdd-runner.ts` and `aisdlc verify testing`.
