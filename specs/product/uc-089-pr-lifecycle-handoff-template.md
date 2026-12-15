---
id: UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
type: use-case
title: Maintain a Living Pull Request Lifecycle Tracker and Cross-IDE Cloud Resumption Block via aisdlc pr sync
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
---


# UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE: Maintain a Living Pull Request Lifecycle Tracker and Cross-IDE Cloud Resumption Block via aisdlc pr sync

## Summary
As an ACT-HUMAN-ENGINEER
I want Pull Request templates and active Draft/Open Pull Request bodies to carry a marker-bounded `TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE` synchronized deterministically from on-disk SDD state (`handoff.yaml`, `tasks.md`, active phase, working branch) via `aisdlc pr sync`, with agent skills and process docs enforcing Draft PR initialization at Step 0 and updates at every phase transition
To resume any in-flight AI-SDLC change seamlessly from a cloud agent or a different IDE without losing lifecycle state, checkpoint status, or human-edited PR governance content.

## Preconditions
- `[PRE-1]` An active SDD change directory exists on disk (`specs/changes/active/<change-id>/`) or explicit change metadata is supplied, and the target PR body file (when `--file` is used) resides inside the workspace root.
- `[PRE-2]` When updating an existing PR template or PR body file, the `<!-- AI-SDLC-LIFECYCLE-START -->` and `<!-- AI-SDLC-LIFECYCLE-END -->` markers are either both absent (allowing deterministic insertion) or form a single well-ordered pair.

## Main Flow
1. At Step 0 of an SDD change (`aisdlc-increment`, `aisdlc-greenfield`, or `aisdlc-legacy-onboarding`), `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` opens a Draft PR initialized from `.github/PULL_REQUEST_TEMPLATE.md` (mirrored in `templates/sdd/pull-request.template.md` and starter templates) containing the `TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE` block alongside all mandatory PR governance sections.
2. At each phase transition (Step 0 Scope/Draft PR -> Step 1 Product/Sec/Privacy -> Step 2 SDD/Design -> Checkpoint 1 + Human Gate 1 -> Step 4 Red QA -> Step 5 Green/Refactor Dev -> Checkpoint 2 -> Step 6 Ready for Review / Integration), `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` executes `aisdlc pr sync` (targeting stdout, a workspace file, or a GitHub PR body).
3. `@aisdlc/core` reads on-disk SDD state (`handoff.yaml`, `tasks.md`, active phase, working branch), validates target path confinement and marker integrity (`PR-LIFECYCLE-PENDING -> PR-LIFECYCLE-SYNCING`), and renders the deterministic lifecycle table, change metadata (`CHG-*`, `HOF-*`, `UC-*`, friction profile, branch, active `TSK-*`, checkpoint statuses, next specialist role), and Cross-IDE / Cloud Agent Resumption Block (`git fetch`, `git checkout`, `npx aisdlc context pack <TSK-ID>`, `get_active_handoff`, and copy-pasteable invocation prompt).
4. `@aisdlc/core` idempotently replaces only the content between `<!-- AI-SDLC-LIFECYCLE-START -->` and `<!-- AI-SDLC-LIFECYCLE-END -->` while preserving all human edits and existing governance sections outside the markers (`PR-LIFECYCLE-SYNCING -> PR-LIFECYCLE-SYNCED`).
5. A cloud agent, another IDE session, or `ACT-TECH-LEAD` reads the living PR body and runs the resumption bootstrap commands to continue the change from the exact active phase and task.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` The target file path escapes the workspace root (path traversal), the referenced SDD change state is missing/unreadable, or marker boundaries in the target PR body are malformed/unpaired/duplicated (`PRE-2`), blocking `aisdlc pr sync` with a non-zero exit code and deterministic diagnostic without modifying the target file (`PR-LIFECYCLE-SYNCING -> PR-LIFECYCLE-BLOCKED`).

## Non-Functional Constraints
- **Idempotency & Determinism**: Running `aisdlc pr sync` repeatedly against unchanged SDD state MUST produce byte-identical output and zero diff on subsequent runs.
- **Non-Destructive Updates**: Content outside `<!-- AI-SDLC-LIFECYCLE-START -->` ... `<!-- AI-SDLC-LIFECYCLE-END -->` (including SDD Identification, Plan Execution Matrix `[X]` vs `[O]`, Weak Points Map, Attack Surface STRIDE, Dependencies & Licenses, Pre-Flight Checklist, Contingency & Rollback, and KPI Summary) MUST never be clobbered.
- **Sanitized Rendering**: Rendered SDD fields embedded inside the lifecycle block MUST NOT inject raw HTML comment markers that could prematurely close or corrupt the marker boundary.
