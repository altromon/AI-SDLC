---
id: FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
type: functional-requirement
title: Living PR Lifecycle Tracker Template, Deterministic aisdlc pr sync Helper, and Playbook Integration
status: draft
derived-from:
  - UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
verification:
  - scenario-ref: SB-089-NOMINAL-PR-LIFECYCLE-SYNC
  - scenario-ref: SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD
uses-terms:
  - TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
---


## Requirement

1. **Living PR Lifecycle Tracker & Cross-IDE / Cloud Resumption Block in Templates**:
   - `.github/PULL_REQUEST_TEMPLATE.md`, `templates/sdd/pull-request.template.md`, and bundled starter templates (`aisdlc init`) MUST include a deterministic marker-bounded section (`<!-- AI-SDLC-LIFECYCLE-START -->` ... `<!-- AI-SDLC-LIFECYCLE-END -->`) containing:
     - Current lifecycle phase and phase progression table/checklist across the AI-SDLC workflow (Step 0 Scope/Draft PR -> Step 1 Product/Sec/Privacy -> Step 2 SDD/Design -> Checkpoint 1 + Human Gate 1 -> Step 4 Red QA -> Step 5 Green/Refactor Dev -> Checkpoint 2 -> Step 6 Ready for Review / Integration).
     - Active change metadata: `CHG-*`, `HOF-*`, `UC-*`, friction profile (`patch | minor | major`), working branch, active task (`TSK-*`), checkpoint statuses (`pending | passed | blocked`), and next recommended specialist role.
     - Cross-IDE / Cloud Agent Resumption Block with deterministic bootstrap commands (`git fetch`, `git checkout`, `npx aisdlc context pack <TSK-ID>`, `get_active_handoff`) and a copy-pasteable invocation prompt so any cloud agent or IDE can resume cleanly with zero context loss.
   - All existing mandatory PR governance sections (SDD Identification, Plan Execution Matrix `[X]` vs `[O]`, Weak Points Map, Attack Surface STRIDE, Dependencies & Licenses, Pre-Flight Checklist, Contingency & Rollback, KPI Summary) MUST be preserved intact.
2. **Deterministic Core & CLI Synchronization (`aisdlc pr sync`)**:
   - `@aisdlc/core` and `@aisdlc/cli` MUST provide `aisdlc pr sync` to generate and idempotently update the marker-bounded `AI-SDLC-LIFECYCLE` block in a workspace PR template/body file, stdout, or GitHub PR body from on-disk SDD state (`handoff.yaml`, `tasks.md`, active phase, branch) without clobbering human edits outside the markers.
   - `aisdlc pr sync` MUST fail closed with a non-zero exit code and leave target files unmodified when a target file path escapes the workspace root, when SDD state is missing/unreadable, or when `AI-SDLC-LIFECYCLE` markers are unpaired, inverted, or duplicated.
   - Dynamic SDD field values rendered into the lifecycle block MUST sanitize/escape raw HTML comment delimiters (`<!--`, `-->`) to prevent marker-boundary injection.
3. **Agent Lifecycle Playbooks & Process Governance Alignment**:
   - Agent lifecycle skills (`aisdlc-increment`, `aisdlc-greenfield`, `aisdlc-legacy-onboarding` via `packages/core/src/init/agent-templates.ts` and `aisdlc sync`) and process docs (`process/01_governance_and_roles.md`, `process/11_git_branching_and_lifecycle.md`) MUST direct agents to initialize a Draft PR using the living PR template at Step 0 and run `aisdlc pr sync` at every phase transition.

## Rationale

Persisting the active AI-SDLC workflow phase, checkpoint statuses, and deterministic resumption bootstrap commands directly inside the Pull Request bridges local IDE sessions and cloud agents without sacrificing human-edited PR governance sections or introducing non-deterministic template drift.
