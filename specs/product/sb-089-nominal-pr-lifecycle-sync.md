---
id: SB-089-NOMINAL-PR-LIFECYCLE-SYNC
type: structured-behaviour
title: Idempotently Synchronize the Living PR Lifecycle Tracker and Resumption Block from On-Disk SDD State
status: draft
illustrates:
  - UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
covers-transition:
  lifecycle: LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE
  transition: TR-089-SYNC-PASS
given:
  - an active SDD change on disk with valid handoff.yaml, tasks.md, working branch, and current workflow phase
  - a PR body containing human-edited governance sections and valid AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END markers
when: aisdlc pr sync updates the PR body from on-disk SDD state
then:
  - the command exits with status 0 and transitions to PR-LIFECYCLE-SYNCED
  - the marker-bounded block reflects the current phase progression table, CHG-*, HOF-*, UC-*, friction profile, working branch, active TSK-*, checkpoint statuses, next recommended specialist role, and Cross-IDE / Cloud Agent Resumption Block commands
  - all human-edited content and existing mandatory PR governance sections outside the markers remain byte-for-byte preserved
  - re-running aisdlc pr sync with unchanged SDD state produces byte-identical output
uses-terms:
  - TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
---


## Intent

[COVERS: NOMINAL]
Verifies deterministic, idempotent rendering and marker-bounded updating of `TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE` without clobbering human edits or existing PR governance sections.

## Boundaries

Covers `TR-089-SYNC-PASS` (`PR-LIFECYCLE-SYNCING -> PR-LIFECYCLE-SYNCED`) on `LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE` and `FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001`.
