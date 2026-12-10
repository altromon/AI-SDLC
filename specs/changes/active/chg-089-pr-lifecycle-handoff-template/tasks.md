---
id: TSK-PLAN-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
type: task-plan
change-id: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
title: 'Verifiable Task Breakdown: Living PR Lifecycle Tracker and Cross-IDE Resumption Template'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 2
  human-review-plan-count: 2
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-089-01
    title: Implement pure core PR lifecycle reporter (SDD state resolver, HTML comment sanitizer, marker-bounded idempotent injector, workspace path confinement) in packages/core/src/reporters/pr-lifecycle.ts with unit tests
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- pr-lifecycle && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
    implements-contracts:
      - PrLifecycleCoreContract.sanitizeLifecycleField
      - PrLifecycleCoreContract.resolveActivePrLifecycleState
      - PrLifecycleCoreContract.formatPrLifecycleMarkdown
      - PrLifecycleCoreContract.injectLifecycleIntoPrBody
      - PrLifecycleCoreContract.syncPrLifecycleFile
    satisfies-requirements:
      - FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
  - id: TSK-089-02
    title: Implement aisdlc pr sync CLI command in packages/cli/src/commands/pr.ts and wire it in packages/cli/src/index.ts (mirroring aisdlc kpi pr with --update-file/--file, --json, stdout; no version bump) with CLI unit tests
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- pr-sync && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CLI
      - CMP-CORE
    implements-contracts:
      - PrLifecycleCliContract.runPrSync
      - PrLifecycleCoreContract.syncPrLifecycleFile
    satisfies-requirements:
      - FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
  - id: TSK-089-03
    title: Update .github/PULL_REQUEST_TEMPLATE.md, templates/sdd/pull-request.template.md, bundled starter-templates.ts (scripts/generate-starters.ts), agent lifecycle playbooks (agent-templates.ts + sync:agents), and process governance docs
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- pr-lifecycle && pnpm run verify:skills
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
    implements-contracts:
      - PrLifecycleCoreContract.formatPrLifecycleMarkdown
      - PrLifecycleCoreContract.injectLifecycleIntoPrBody
    satisfies-requirements:
      - FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
  - id: TSK-089-04
    title: Author executable Cucumber BDD step definitions for CHG-089 SB/LC features, emit fresh verification-evidence.json, and verify full test, BDD, typecheck, and Quality Gate suite
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: cucumber-bdd
      command-or-criteria: pnpm test && pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
    implements-contracts:
      - PrLifecycleCoreContract.resolveActivePrLifecycleState
      - PrLifecycleCoreContract.formatPrLifecycleMarkdown
      - PrLifecycleCoreContract.injectLifecycleIntoPrBody
      - PrLifecycleCoreContract.syncPrLifecycleFile
      - PrLifecycleCliContract.runPrSync
    satisfies-requirements:
      - FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
supersedes: null
superseded-by: null
---

# Verifiable Task Breakdown: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE

> **Version Freeze Constraint**: Do **NOT** bump version numbers in root `package.json`, `packages/*/package.json`, or `.aisdlc.json` (`6.0.0` preserved) in any task of `CHG-089`.

## 1. Human Autonomy and Governance Classification Matrix

| Autonomy Mode | Badge | Activation Criterion | Agent & Human Behavior |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Bounded template/playbook/doc alignment and BDD step verification governed by approved specs (`2` tasks). | Autonomous execution with full unit, BDD, and Quality Gate verification. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | Pure core reporter contract with security confinement/marker guardrails and new `aisdlc pr sync` CLI subcommand (`2` tasks). | Requires Human Gate 1 plan approval prior to implementation. |
| **`AMBIGUOUS`** | 🟠 | Unresolved product or architectural ambiguity (`0` tasks in `CHG-089`). | Blocked until upstream clarification. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Destructive production infrastructure or irreversible key operations (`0` tasks). | Direct human execution only. |

---

## 2. Detailed Task Plan and Verification Criteria

### TSK-089-01: Pure Core PR Lifecycle Reporter (`packages/core/src/reporters/pr-lifecycle.ts`)
- **ID**: `TSK-089-01`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CORE`
- **Requirements**: `FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001`
- **Scope**:
  - Implement `PR_LIFECYCLE_START_TAG`, `PR_LIFECYCLE_END_TAG`, `PrLifecycleState`, `PrLifecycleValidationError` (including distinct `TARGET_FILE_NOT_FOUND`), `sanitizeLifecycleField`, `resolveActivePrLifecycleState`, `formatPrLifecycleMarkdown`, `injectLifecycleIntoPrBody`, and `syncPrLifecycleFile` in `packages/core/src/reporters/pr-lifecycle.ts`.
  - Enforce hardened workspace path confinement (`realpathSync` root/target, `win32` case-insensitive containment, `lstatSync` ancestor & leaf symlink walk, canonicalized case-insensitive `.git` rejection, `stat.isFile()` validation, distinct `TARGET_FILE_NOT_FOUND`), non-reassembling sanitizer (stripping `<`, `>`, `` ` ``, `\r`, `\n`, `|`, control chars), strict `branch`/`activeTaskId` allowlists, standalone-line outside-fence marker matching, EOL preservation on file write, self-contained Cross-IDE resumption block (`git fetch && git checkout && git pull --ff-only`, graceful `NONE`/empty `activeTaskId`, explicit on-disk spec paths), byte-for-byte preservation outside markers, and byte-identical idempotency on repeated runs.
  - Export public symbols from `packages/core/src/index.ts` and add comprehensive unit tests covering nominal, boundary, and fail-closed guardrail scenarios.
- **Verification**: `pnpm test -- pr-lifecycle && pnpm run typecheck`

### TSK-089-02: CLI `aisdlc pr sync` Subcommand (`packages/cli/src/commands/pr.ts`)
- **ID**: `TSK-089-02`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CLI`, `CMP-CORE`
- **Requirements**: `FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001`
- **Scope**:
  - Implement `runPrSync` in `packages/cli/src/commands/pr.ts` and wire `aisdlc pr sync` in `packages/cli/src/index.ts` supporting `--change`, `--phase`, `--task`, `--checkpoint1`, `--checkpoint2`, `--next-role`, `--branch`, `--stdin`, `-u/--update-file`, `-f/--file`, `--json`, and `-r/--root`.
  - Mirror `aisdlc kpi pr` conventions (default stdout lifecycle block, `--stdin` non-destructive PR body merge to stdout for `gh pr view --json body -q .body | aisdlc pr sync --stdin | gh pr edit --body-file -`, in-place confined update with `--update-file`/`--file`, structured JSON with `--json`, reject `--stdin` combined with `--update-file`/`--file` and conflicting `--update-file`+`--file` with `INVALID_OPTION`, exit 0 on `PR-LIFECYCLE-SYNCED`, exit 1 with deterministic stderr diagnostic on `PR-LIFECYCLE-BLOCKED`).
  - Add CLI unit tests covering stdout, `--stdin` merge, `--update-file`, `--json`, conflicting flag rejection, idempotency, and fail-closed exit codes. **No version bump**.
- **Verification**: `pnpm test -- pr-sync && pnpm run typecheck`

### TSK-089-03: Living PR Templates, Bundled Starters, Agent Playbooks & Process Docs
- **ID**: `TSK-089-03`
- **Autonomy Mode**: `AUTONOMOUS` 🟢
- **Components**: `CMP-CORE`, `CMP-CLI`
- **Requirements**: `FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001`
- **Scope**:
  - Add the marker-bounded `<!-- AI-SDLC-LIFECYCLE-START -->` ... `<!-- AI-SDLC-LIFECYCLE-END -->` section (Phase Progression Table, Active Change Metadata, Cross-IDE / Cloud Agent Resumption Block) to `.github/PULL_REQUEST_TEMPLATE.md` and `templates/sdd/pull-request.template.md` while keeping Sections 1–8 completely intact.
  - Regenerate `packages/core/src/init/starter-templates.ts` via `pnpm exec tsx scripts/generate-starters.ts`.
  - Update `aisdlc-increment`, `aisdlc-greenfield`, and `aisdlc-legacy-onboarding` in `packages/core/src/init/agent-templates.ts` to instruct Draft PR initialization at Step 0 and non-destructive `gh pr view --json body -q .body | aisdlc pr sync --stdin | gh pr edit --body-file -` updates at every phase transition, then run `pnpm run sync:agents` to synchronize all IDE mirrors.
  - Update `process/01_governance_and_roles.md` and `process/11_git_branching_and_lifecycle.md` to document the Living PR Lifecycle Tracker and `aisdlc pr sync` workflow.
- **Verification**: `pnpm test -- pr-lifecycle && pnpm run verify:skills`

### TSK-089-04: Executable BDD Steps, Fresh Verification Evidence & Full Gate Suite
- **ID**: `TSK-089-04`
- **Autonomy Mode**: `AUTONOMOUS` 🟢
- **Components**: `CMP-CORE`, `CMP-CLI`
- **Requirements**: `FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001`
- **Scope**:
  - Author executable Cucumber BDD step definitions for `CHG-089` (`SB-089-NOMINAL-PR-LIFECYCLE-SYNC`, `SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD`, `LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE`), emit fresh `reports/verification-evidence.json`, and verify `pnpm test`, `pnpm run test:bdd`, `pnpm run verify:all`, and `pnpm run typecheck` pass with zero regressions.
- **Verification**: `pnpm test && pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck`

---

## 3. Revision History

| Version | Date | Author / Agent | Change Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-10 | agent-system-architect | Complete verifiable task plan (TSK-089-01..04) with governance classification and version-freeze constraint | CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE |
| **1.1.0** | 2026-12-10 | agent-system-architect | Checkpoint 1 Remediation (Round 1): aligned TSK-089-01..03 scopes with `--stdin` merge mode, hardened workspace confinement, non-reassembling sanitizer, allowlists, standalone-line outside-fence matching, and EOL preservation | CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE |
