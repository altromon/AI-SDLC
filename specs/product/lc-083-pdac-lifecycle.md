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
    from: [DRAFT]
    to: VALIDATED
    trigger: Validation requested
  - id: TR-ACCEPT
    title: Accept Artifact
    from: [VALIDATED]
    to: ACTIVE
    trigger: Zero diagnostic errors
  - id: TR-REJECT
    title: Reject Artifact
    from: [VALIDATED]
    to: REJECTED
    trigger: Diagnostic errors detected
---

## States

`DRAFT` (initial), `VALIDATED` (intermediate), `ACTIVE` (terminal), `REJECTED` (terminal).
[ACTIVE -> NOMINAL]
[REJECTED -> FAIL]

## Transitions

- `TR-VALIDATE`: `DRAFT -> VALIDATED`
- `TR-ACCEPT`: `VALIDATED -> ACTIVE`
- `TR-REJECT`: `VALIDATED -> REJECTED`
