---
id: DSG-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
type: spec-design
change-id: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
title: "Technical Design: Living PR Lifecycle Tracker and Cross-IDE Resumption Template"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE"
architecture-component: "CMP-CORE"
enclave: "SEC-ENC-DMZ"
status: draft
pdac-scope: cited
contracts:
  - PrLifecycleCoreContract.sanitizeLifecycleField
  - PrLifecycleCoreContract.resolveActivePrLifecycleState
  - PrLifecycleCoreContract.formatPrLifecycleMarkdown
  - PrLifecycleCoreContract.injectLifecycleIntoPrBody
  - PrLifecycleCoreContract.syncPrLifecycleFile
  - PrLifecycleCliContract.runPrSync
citations:
  - id: UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
    digest: sha256:53edff09afd2e6979d4c912254a8f302740ef037a25fa826783efb4431a1c605
    comment: Primary Use Case for CHG-089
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
    digest: sha256:231c580d2a929e08a8aa3fb08263b570d12d4d0cb5c3b8231aaf06d1c354d188
    comment: Core engine component owning pure pr-lifecycle reporter, starter templates, and agent playbooks
  - id: CMP-CLI
    digest: sha256:d3c762bfd60e71a512179e0fb0ea2bafc73bba84ec55377defa849f56470688e
    comment: CLI driving adapter exposing aisdlc pr sync
---

# Technical Design: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE

> **Version Freeze Constraint**: Friction profile is `minor` with **NO version bump** — keep `6.0.0` in root `package.json`, `packages/*/package.json`, and `.aisdlc.json`.

## 1. Architectural Mapping & Hexagonal Boundaries (Ports & Adapters)

`CHG-089` follows strict **Modular & Hexagonal Architecture** and **Simplicity First (YAGNI)** within existing components `CMP-CORE` (`@aisdlc/core`) and `CMP-CLI` (`@aisdlc/cli`) — no redundant `CMP-*` components and no remote GitHub API client complexity:

- **Application Core (`CMP-CORE` — `packages/core/src/reporters/pr-lifecycle.ts`, exported via `packages/core/src/index.ts`)**:
  - Pure, deterministic functions for resolving on-disk SDD change state (`handoff.yaml`, `tasks.md`, `spec.md`, working branch), sanitizing dynamic fields, rendering the marker-bounded `AI-SDLC-LIFECYCLE` Markdown block, validating marker integrity, and performing workspace-confined idempotent file updates.
  - Mirrors `packages/core/src/reporters/pr-kpis.ts` (`KPI_SUMMARY_START_TAG` / `KPI_SUMMARY_END_TAG` + `injectKpisIntoPrBody`).
- **Driving Adapter (`CMP-CLI` — `packages/cli/src/commands/pr.ts` + `packages/cli/src/index.ts`)**:
  - Exposes `aisdlc pr sync` mirroring `aisdlc kpi pr` (`--update-file` / `--file`, stdout, `--json`, `--root`) plus optional SDD overrides (`--change`, `--phase`, `--task`, `--checkpoint1`, `--checkpoint2`, `--next-role`, `--branch`).
  - Completely shell-free for PR body updates: engineers/agents pipe stdout to `gh pr edit --body-file -` or update a local file via `--update-file <path>`.
- **Templates & Bundled Starters (`CMP-CORE` & Repository Root)**:
  - `.github/PULL_REQUEST_TEMPLATE.md` and `templates/sdd/pull-request.template.md` include the marker-bounded `<!-- AI-SDLC-LIFECYCLE-START -->` ... `<!-- AI-SDLC-LIFECYCLE-END -->` section while preserving all existing mandatory governance sections (Sections 1–8) verbatim.
  - `scripts/generate-starters.ts` regenerates `packages/core/src/init/starter-templates.ts` so `aisdlc init` scaffolds the updated PR template.
- **Agent Lifecycle Playbooks & Process Docs (`CMP-CORE` & `process/`)**:
  - `packages/core/src/init/agent-templates.ts` updates `aisdlc-increment`, `aisdlc-greenfield`, and `aisdlc-legacy-onboarding`, propagated to all IDE mirrors via `pnpm run sync:agents`.
  - `process/01_governance_and_roles.md` and `process/11_git_branching_and_lifecycle.md` document the Step 0 Draft PR + `aisdlc pr sync` phase-transition contract.

### Component Interaction Diagram (Mermaid)

```mermaid
flowchart TD
    subgraph Driving_Adapter["Driving Adapter (CMP-CLI: @aisdlc/cli)"]
        CLI["aisdlc pr sync (packages/cli/src/commands/pr.ts)"]
    end

    subgraph Core_Domain["Pure Application Core (CMP-CORE: @aisdlc/core)"]
        RESOLVE["resolveActivePrLifecycleState()"]
        SANITIZE["sanitizeLifecycleField()"]
        RENDER["formatPrLifecycleMarkdown()"]
        INJECT["injectLifecycleIntoPrBody()"]
        SYNC["syncPrLifecycleFile()"]
    end

    subgraph Driven_Adapters["Driven Adapters (Local FS & Templates)"]
        SDD["specs/changes/active/<id>/ (handoff.yaml, tasks.md, spec.md)"]
        PR_TPL[".github/PULL_REQUEST_TEMPLATE.md & templates/sdd/pull-request.template.md"]
        STARTERS["packages/core/src/init/starter-templates.ts"]
        SKILLS["packages/core/src/init/agent-templates.ts -> sync:agents"]
    end

    CLI --> RESOLVE
    CLI --> RENDER
    CLI --> SYNC
    RESOLVE --> SDD
    RENDER --> SANITIZE
    SYNC --> INJECT
    SYNC --> PR_TPL
    PR_TPL --> STARTERS
    SKILLS --> CLI
```

### Runtime Sequence Diagram (Mermaid)

```mermaid
sequenceDiagram
    actor User as ACT-HUMAN-ENGINEER / ACT-AI-AGENT
    participant CLI as aisdlc pr sync (CMP-CLI)
    participant Core as pr-lifecycle.ts (CMP-CORE)
    participant FS as Workspace FS

    User->>CLI: aisdlc pr sync [--change <id>] [--update-file <path>] [--json]
    CLI->>Core: resolveActivePrLifecycleState(rootDir, opts)
    Core->>FS: Read handoff.yaml, tasks.md, spec.md (confined to rootDir)
    alt Missing or unreadable SDD state
        Core-->>CLI: throw PrLifecycleValidationError (PR-LIFECYCLE-BLOCKED)
        CLI-->>User: Exit 1 + deterministic diagnostic
    else Valid SDD state
        Core-->>CLI: PrLifecycleState
        CLI->>Core: formatPrLifecycleMarkdown(state) (sanitized fields)
        alt --update-file / --file provided
            CLI->>Core: syncPrLifecycleFile(rootDir, targetFile, state)
            Core->>FS: Confine path (isSafeWithinRoot, reject symlinks & .git/)
            Core->>Core: injectLifecycleIntoPrBody(original, block)
            alt Path escape or malformed/duplicated markers
                Core-->>CLI: throw PrLifecycleValidationError (PR-LIFECYCLE-BLOCKED)
                CLI-->>User: Exit 1 (target file untouched)
            else Valid & changed (or byte-identical no-op)
                Core->>FS: atomicWriteFile if changed
                Core-->>CLI: PrLifecycleSyncResult (PR-LIFECYCLE-SYNCED)
                CLI-->>User: Exit 0
            end
        else stdout / --json
            CLI-->>User: Emit Markdown or JSON + Exit 0
        end
    end
```

---

## 2. Data Contracts and Interfaces

### 2.1 Core Module (`packages/core/src/reporters/pr-lifecycle.ts`)

```ts
export const PR_LIFECYCLE_START_TAG = '<!-- AI-SDLC-LIFECYCLE-START -->';
export const PR_LIFECYCLE_END_TAG = '<!-- AI-SDLC-LIFECYCLE-END -->';

export type PrLifecyclePhaseId =
  | 'step-0'
  | 'step-1'
  | 'step-2'
  | 'checkpoint-1'
  | 'step-4'
  | 'step-5'
  | 'checkpoint-2'
  | 'step-6';

export type PrCheckpointStatus = 'pending' | 'passed' | 'blocked';

export interface PrLifecycleState {
  changeDir: string;
  changeId: string;
  handoffId: string;
  useCases: string[];
  profile: 'patch' | 'minor' | 'major';
  branch: string;
  activePhase: PrLifecyclePhaseId;
  activeTaskId: string;
  checkpoint1Status: PrCheckpointStatus;
  checkpoint2Status: PrCheckpointStatus;
  nextSpecialistRole: string;
  completedTasksCount: number;
  totalTasksCount: number;
}

export interface PrLifecycleSyncOptions {
  change?: string;
  phase?: PrLifecyclePhaseId;
  task?: string;
  checkpoint1?: PrCheckpointStatus;
  checkpoint2?: PrCheckpointStatus;
  nextRole?: string;
  branch?: string;
}

export interface PrLifecycleSyncResult {
  state: PrLifecycleState;
  lifecycleState: 'PR-LIFECYCLE-SYNCED';
  markdown: string;
  updatedFile?: string;
  changed: boolean;
}

export class PrLifecycleValidationError extends Error {
  readonly code: 'PATH_TRAVERSAL' | 'MISSING_SDD_STATE' | 'MALFORMED_MARKERS' | 'INVALID_OPTION';
  readonly lifecycleState = 'PR-LIFECYCLE-BLOCKED';
}
```

### 2.2 Pure Core Functions (`PrLifecycleCoreContract`)
1. `sanitizeLifecycleField(value: string): string`:
   - Replaces raw HTML comment delimiters (`<!--` and `-->`) and collapses newlines/pipes so embedded SDD metadata cannot close or corrupt `<!-- AI-SDLC-LIFECYCLE-END -->` or break Markdown tables.
2. `resolveActivePrLifecycleState(rootDir: string, options?: PrLifecycleSyncOptions): PrLifecycleState`:
   - Resolves the active change directory under `specs/changes/active/`:
     - If `options.change` is provided, matches exact directory name or `changeId` inside `handoff.yaml` (rejecting path traversal segments `..`, `/`, `\` in `options.change`).
     - Otherwise, prefers the active change whose directory or `changeId` matches the current git branch slug, or falls back to the sole active change directory if unambiguous. If none can be resolved or `handoff.yaml`/`tasks.md` is missing/unparseable, throws `PrLifecycleValidationError('MISSING_SDD_STATE')`.
   - Parses `handoff.yaml` (`changeId`, `id` -> `handoffId`, `subgraph.useCases`), `spec.md` frontmatter (`profile`, default `'minor'`), and `tasks.md` frontmatter (`tasks[]` statuses -> `completedTasksCount`, `totalTasksCount`, first non-`COMPLETED` task -> `activeTaskId`).
   - Resolves working branch via `options.branch` or shell-free `execFileSync('git', ['branch', '--show-current'], { cwd: rootDir, shell: false })` (fallback `'detached-head'`).
   - Infers `activePhase`, `checkpoint1Status`, `checkpoint2Status`, and `nextSpecialistRole` deterministically from task statuses when not explicitly overridden via options.
3. `formatPrLifecycleMarkdown(state: PrLifecycleState): string`:
   - Emits deterministic LF-normalized Markdown bounded by `PR_LIFECYCLE_START_TAG` and `PR_LIFECYCLE_END_TAG` with:
     - **Phase Progression Table** across all 8 canonical phases (`Step 0: Scope & Draft PR`, `Step 1: Product / Security / Privacy`, `Step 2: SDD & Technical Design`, `Checkpoint 1 + Human Gate 1`, `Step 4: Red QA (Failing Tests)`, `Step 5: Green & Refactor Dev`, `Checkpoint 2 (Pre-Merge Audit)`, `Step 6: Ready for Review & Integration`) showing `[x]` for completed phases, `[>]` for active phase, and `[ ]` for upcoming phases.
     - **Active Change Metadata Table**: `CHG-*`, `HOF-*`, `UC-*`, Friction Profile, Working Branch, Active Task (`TSK-*`), Task Progress (`X / Y`), Checkpoint 1 status, Checkpoint 2 status, Next Recommended Specialist Role.
     - **Cross-IDE / Cloud Agent Resumption Block**: copy-pasteable shell commands (`git fetch origin`, `git checkout <branch>`, `npx aisdlc context pack <TSK-ID>`) + MCP call (`get_active_handoff`) + deterministic resumption prompt referencing `specs/changes/active/<changeDir>/handoff.yaml` and `tasks.md`.
   - Zero volatile timestamps or dates so repeated runs against unchanged SDD state are byte-for-byte identical.
4. `injectLifecycleIntoPrBody(originalBody: string, lifecycleMarkdown: string): string`:
   - Counts occurrences of `PR_LIFECYCLE_START_TAG` and `PR_LIFECYCLE_END_TAG`.
   - If `startCount === 0 && endCount === 0`: prepends `${lifecycleMarkdown}\n\n${originalBody.trimStart()}` cleanly.
   - If `startCount === 1 && endCount === 1` and `startIndex < endIndex`: replaces strictly `[startIndex, endIndex + END_TAG.length)` with `lifecycleMarkdown`, preserving every byte outside the markers (`before` and `after`) verbatim.
   - Otherwise (unpaired, inverted `endIndex < startIndex`, or duplicated `> 1`): throws `PrLifecycleValidationError('MALFORMED_MARKERS')`.
5. `syncPrLifecycleFile(rootDir: string, targetFile: string, state: PrLifecycleState): PrLifecycleSyncResult`:
   - Resolves `realRoot = fs.realpathSync(rootDir)`.
   - Rejects paths containing `.git` path segments, symlinks, or paths resolving outside `realRoot` (`isSafeWithinRoot` + parent-dir `realpathSync` check) with `PrLifecycleValidationError('PATH_TRAVERSAL')`.
   - Rejects missing target files with `PrLifecycleValidationError('PATH_TRAVERSAL')` or descriptive error without creating arbitrary files.
   - Runs `injectLifecycleIntoPrBody`, compares against original bytes, writes via `atomicWriteFile` only if `updated !== original`, and returns `PrLifecycleSyncResult`.

### 2.3 CLI Adapter (`PrLifecycleCliContract` — `packages/cli/src/commands/pr.ts`)
- Registers `program.command('pr').command('sync')` in `packages/cli/src/index.ts`:
  - `--change <id>`: Active change directory or `CHG-*` ID
  - `--phase <phase>`: Current lifecycle phase (`step-0|step-1|step-2|checkpoint-1|step-4|step-5|checkpoint-2|step-6`)
  - `--task <taskId>`: Active task ID override (`TSK-*`)
  - `--checkpoint1 <status>`: Checkpoint 1 status (`pending|passed|blocked`)
  - `--checkpoint2 <status>`: Checkpoint 2 status (`pending|passed|blocked`)
  - `--next-role <role>`: Next recommended specialist agent
  - `--branch <branch>`: Working branch override
  - `-u, --update-file <path>` / `-f, --file <path>`: Workspace PR body/template file to update in-place
  - `--json`: Output structured JSON (`PrLifecycleSyncResult`)
  - `-r, --root <path>`: Project root directory
- `runPrSync(options: PrSyncCliOptions): boolean` returns `true` (exit 0) on `PR-LIFECYCLE-SYNCED` and `false` (exit 1) with deterministic stderr diagnostic on `PR-LIFECYCLE-BLOCKED`.

---

## 3. Error Handling, Guardrails & AST Quality Thresholds
- **Fail-Closed Guarantee (`LC-089`)**: Every validation failure (`PATH_TRAVERSAL`, `MISSING_SDD_STATE`, `MALFORMED_MARKERS`, `INVALID_OPTION`) throws `PrLifecycleValidationError` before any filesystem write occurs. Target files are never truncated or partially written.
- **No Shell Execution**: `execFileSync('git', ['branch', '--show-current'], { cwd: rootDir, shell: false })` is used only when `--branch` is not supplied; no `execSync` or shell interpolation anywhere.
- **AST Quality Compliance (`quality-policy.yaml`)**: Every function in `pr-lifecycle.ts` and `pr.ts` is kept small and cohesive (`CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, `MI >= 50`).

---

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new third-party dependencies are introduced. Existing dependencies remain 100% compliant with `license-policy.yaml`.

---

## 5. Revision History

| Version | Date | Author | Change Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-10 | agent-system-architect | Initial modular/hexagonal technical design for CHG-089 (Living PR Lifecycle Tracker & `aisdlc pr sync`) | CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE |
