---
id: TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
type: domain-term
title: Living Pull Request Lifecycle Tracker and Cross-IDE Resumption Block
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

A deterministic, marker-bounded Markdown section (`<!-- AI-SDLC-LIFECYCLE-START -->` ... `<!-- AI-SDLC-LIFECYCLE-END -->`) embedded inside Pull Request templates (`.github/PULL_REQUEST_TEMPLATE.md`, `templates/sdd/pull-request.template.md`, and bundled `aisdlc init` templates) and active Pull Request bodies. It records the current AI-SDLC workflow phase, phase progression checklist (Step 0 Draft PR through Step 6 Ready for Review / Integration), active change metadata (`CHG-*`, `HOF-*`, `UC-*`, friction profile, working branch, active `TSK-*`, checkpoint statuses, next recommended specialist role), and a copy-pasteable Cross-IDE / Cloud Agent Resumption Block with deterministic bootstrap commands (`git fetch`, `git checkout`, `npx aisdlc context pack <TSK-ID>`, `get_active_handoff`) while preserving all existing PR governance sections outside the markers.

## Distinguish From

Differs from `TERM-031-WORKFLOW-AGENT-HANDOFF`, which models ephemeral chat-turn handoff blocks emitted by a specialist agent inside a single IDE conversation when stopping for human action. `TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE` is a durable, living Pull Request surface synchronized from on-disk SDD state (`handoff.yaml`, `tasks.md`, active phase, branch) so any cloud agent or different IDE can resume an in-flight change from the PR itself without context loss.

## Usage

Initialized when a Draft PR is opened at Step 0 of an SDD increment, updated idempotently at each phase transition via `aisdlc pr sync`, and referenced by agent lifecycle skills (`aisdlc-increment`, `aisdlc-greenfield`, `aisdlc-legacy-onboarding`) and process governance documentation (`process/01_governance_and_roles.md`, `process/11_git_branching_and_lifecycle.md`).
