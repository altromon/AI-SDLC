---
id: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
type: spec-change-proposal
title: "Living PR Lifecycle Tracker and Cross-IDE Resumption Template"
status: draft
author: "agent-system-architect"
pdac-scope: cited
citations:
  - id: UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
    digest: sha256:53edff09afd2e6979d4c912254a8f302740ef037a25fa826783efb4431a1c605
    comment: Primary Use Case for CHG-089 (GitHub Issue #259)
  - id: TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
    digest: sha256:8261fe958b2d0be5a80cacf899f52056f487af79aebcde05644a99e752109601
    comment: Domain term defining the marker-bounded Living PR Lifecycle Tracker and Cross-IDE Resumption Block
  - id: LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE
    digest: sha256:5cba3698ba79f37c2da22141883699652247c1ca81196c2e2ad7577155a4e79a
    comment: Domain lifecycle state machine governing aisdlc pr sync
  - id: FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
    digest: sha256:53a0915a01717346c232871824b6ec16fe2d268da4148af4ccde788fca65d929
    comment: Functional requirement for PR template, aisdlc pr sync helper, and playbook/process integration
  - id: CMP-CORE
    digest: sha256:3c0c86c308b888a0c7e8c773eb004744518a3f04bea34cb73d4668c2952caedc
    comment: Core engine component owning pure pr-lifecycle reporter, starter templates, and agent playbooks
  - id: CMP-CLI
    digest: sha256:557b6957fbf74aed73c0507e2c77424a1c3b9d49f5f7d147a108cb66056e5ea4
    comment: CLI driving adapter exposing aisdlc pr sync
---

# Change Proposal: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE (GitHub Issue #259)

## 1. Motivation and Scope
When an AI-SDLC change is in flight across multiple specialist phases (Step 0 Draft PR through Step 6 Ready for Review / Integration), engineers and cloud/IDE agents currently lack a durable, deterministic lifecycle status and resumption block inside the Pull Request itself.

`CHG-089` introduces `TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE` and a deterministic synchronization helper (`aisdlc pr sync`):
- **Living PR Templates & Starter Bundling**: Embed a marker-bounded (`<!-- AI-SDLC-LIFECYCLE-START -->` ... `<!-- AI-SDLC-LIFECYCLE-END -->`) lifecycle tracker and Cross-IDE / Cloud Agent Resumption Block into `.github/PULL_REQUEST_TEMPLATE.md`, `templates/sdd/pull-request.template.md`, and bundled `aisdlc init` starter templates (`scripts/generate-starters.ts` -> `packages/core/src/init/starter-templates.ts`) while preserving all existing PR governance sections (Sections 1–8) intact.
- **Pure Core Engine (`@aisdlc/core`)**: Implement `packages/core/src/reporters/pr-lifecycle.ts` to read on-disk SDD state (`handoff.yaml`, `tasks.md`, `spec.md`, working branch), sanitize dynamic fields against HTML comment marker injection, validate workspace path confinement and marker integrity fail-closed (`PR-LIFECYCLE-BLOCKED`), and idempotently render/inject the marker-bounded block (`PR-LIFECYCLE-SYNCED`).
- **CLI Subcommand (`@aisdlc/cli`)**: Expose `aisdlc pr sync` mirroring `aisdlc kpi pr` (`--update-file` / `--file`, stdout, `--json`, `--change`, `--phase`, `--task`, `--checkpoint1`, `--checkpoint2`, `--next-role`, `--branch`, `--root`) — completely shell-free with zero external API complexity.
- **Agent Playbooks & Process Governance**: Update `aisdlc-increment`, `aisdlc-greenfield`, and `aisdlc-legacy-onboarding` in `packages/core/src/init/agent-templates.ts` (propagated via `pnpm run sync:agents`) and `process/01_governance_and_roles.md` / `process/11_git_branching_and_lifecycle.md` to enforce Draft PR initialization at Step 0 and `aisdlc pr sync` updates at every phase transition.
- **Explicit Version Freeze Constraint**: Friction profile is `minor` with **NO version bump** — keep `6.0.0` across root `package.json`, `packages/*/package.json`, and `.aisdlc.json`.

## 2. Evaluated External Dependencies (`license-policy.yaml`)
- **Zero new external dependencies**. All implementation uses existing Node.js built-ins (`fs`, `path`, `child_process` with `execFileSync` and `shell: false`) and already-audited workspace packages (`js-yaml`, `commander`, `picocolors`).
