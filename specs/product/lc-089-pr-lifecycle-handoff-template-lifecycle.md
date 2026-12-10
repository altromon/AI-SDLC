---
id: LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE
type: domain-lifecycle
title: Living Pull Request Lifecycle Block Synchronization State Machine
status: draft
subject: TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
states:
  - id: PR-LIFECYCLE-PENDING
    title: Synchronization Requested
    initial: true
  - id: PR-LIFECYCLE-SYNCING
    title: Resolving SDD State and Validating Marker Boundaries
  - id: PR-LIFECYCLE-SYNCED
    title: Pull Request Lifecycle Block Synchronized
    terminal: true
  - id: PR-LIFECYCLE-BLOCKED
    title: Synchronization Rejected by Guardrail
    terminal: true
transitions:
  - id: TR-089-START
    title: Begin PR Lifecycle Synchronization
    from:
      - PR-LIFECYCLE-PENDING
    to: PR-LIFECYCLE-SYNCING
    trigger: An engineer or agent invokes aisdlc pr sync for an active SDD change
  - id: TR-089-SYNC-PASS
    title: Persist Idempotent Lifecycle Block Update
    from:
      - PR-LIFECYCLE-SYNCING
    to: PR-LIFECYCLE-SYNCED
    trigger: On-disk SDD state is resolved, workspace path confinement holds, and marker boundaries are valid
  - id: TR-089-SYNC-BLOCK
    title: Reject Unsafe or Malformed Synchronization
    from:
      - PR-LIFECYCLE-SYNCING
    to: PR-LIFECYCLE-BLOCKED
    trigger: Target path escapes workspace, SDD state is missing or invalid, or lifecycle markers are malformed or duplicated
---

## Purpose

Defines the deterministic state machine governing `aisdlc pr sync` when rendering and updating `TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE` in Pull Request templates, local PR body files, stdout, or GitHub PR bodies.

## Invariants

Every non-terminal state (`PR-LIFECYCLE-PENDING`, `PR-LIFECYCLE-SYNCING`) has a directed path to a terminal state. A target file is modified only on `TR-089-SYNC-PASS`; whenever `TR-089-SYNC-BLOCK` fires, the target file remains untouched and a non-zero exit code is returned.

## State Semantics

- `PR-LIFECYCLE-PENDING`: initial state when `aisdlc pr sync` is invoked.
- `PR-LIFECYCLE-SYNCING`: intermediate state where `@aisdlc/core` loads on-disk SDD state (`handoff.yaml`, `tasks.md`, active phase, branch), validates workspace path confinement and marker integrity, and renders the sanitized lifecycle block.
- [PR-LIFECYCLE-SYNCED -> NOMINAL]
- [PR-LIFECYCLE-BLOCKED -> FAIL]

## Transition Semantics

- `TR-089-START`: `PR-LIFECYCLE-PENDING -> PR-LIFECYCLE-SYNCING` when `aisdlc pr sync` starts.
- `TR-089-SYNC-PASS`: `PR-LIFECYCLE-SYNCING -> PR-LIFECYCLE-SYNCED` when the marker-bounded block is emitted or idempotently updated without altering content outside the markers.
- `TR-089-SYNC-BLOCK`: `PR-LIFECYCLE-SYNCING -> PR-LIFECYCLE-BLOCKED` when path traversal, missing/invalid SDD state, or malformed/unpaired/duplicated markers are detected.

## Boundaries

Applies to `aisdlc pr sync`, `.github/PULL_REQUEST_TEMPLATE.md`, `templates/sdd/pull-request.template.md`, bundled `aisdlc init` templates, and agent lifecycle playbooks in `BC-AI-SDLC-GOVERNANCE`.
