---
id: LC-083-PDAC-LIFECYCLE
type: domain-lifecycle
title: PDaC v0.3 Artifact Validation Lifecycle
status: active
subject: TERM-083-PDAC-DIGEST
states:
  - id: DRAFT
    title: Draft
    initial: true
  - id: VALIDATED
    title: Validated
  - id: ACTIVE
    title: Active
    terminal: true
  - id: REJECTED
    title: Rejected
    terminal: true
transitions:
  - id: TR-VALIDATE
    title: Validate Artifact
    from:
      - DRAFT
    to: VALIDATED
    trigger: Validation requested
  - id: TR-ACCEPT
    title: Accept Artifact
    from:
      - VALIDATED
    to: ACTIVE
    trigger: Zero diagnostic errors
  - id: TR-REJECT
    title: Reject Artifact
    from:
      - VALIDATED
    to: REJECTED
    trigger: Diagnostic errors detected
---

## Purpose

Defines the deterministic validation lifecycle of a PDaC v0.3 artifact.

## Invariants

Every non-terminal state has a directed path to at least one terminal state (`ACTIVE` or `REJECTED`).

## State Semantics

- `DRAFT`: initial unvalidated state.
- `VALIDATED`: intermediate schema-checked state.
- [ACTIVE -> NOMINAL]
- [REJECTED -> FAIL]

## Transition Semantics

- `TR-VALIDATE`: `DRAFT -> VALIDATED`
- `TR-ACCEPT`: `VALIDATED -> ACTIVE`
- `TR-REJECT`: `VALIDATED -> REJECTED`

## Boundaries

Applies to all governed PDaC v0.3 artifacts outside `pdac-v5-ratchet.json`.
