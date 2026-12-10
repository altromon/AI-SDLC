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
  - Exposes `aisdlc pr sync` mirroring `aisdlc kpi pr` (`--update-file` / `--file`, `--stdin`, stdout, `--json`, `--root`) plus optional SDD overrides (`--change`, `--phase`, `--task`, `--checkpoint1`, `--checkpoint2`, `--next-role`, `--branch`).
  - Completely shell-free for PR body updates with three explicit output modes:
    1. **Default stdout**: emits only the marker-bounded lifecycle block (LF-normalized).
    2. **`--stdin` merge mode (non-destructive GitHub PR update)**: reads the existing PR body from `stdin`, runs `injectLifecycleIntoPrBody`, and writes the full merged PR body to `stdout` (`gh pr view --json body -q .body | aisdlc pr sync --stdin | gh pr edit --body-file -`).
    3. **`--update-file <path>` / `--file <path>`**: performs workspace-confined, EOL-preserving in-place file update.
  - Rejects combining `--stdin` with `--update-file` / `--file`, and rejects conflicting simultaneous `--update-file` and `--file` values, with `PrLifecycleValidationError('INVALID_OPTION')`.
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

    User->>CLI: aisdlc pr sync [--change <id>] [--stdin | --update-file <path>] [--json]
    CLI->>Core: resolveActivePrLifecycleState(rootDir, opts)
    Core->>FS: Read handoff.yaml, tasks.md, spec.md (confined to rootDir)
    alt Missing/unreadable SDD state or invalid allowlist/flags
        Core-->>CLI: throw PrLifecycleValidationError (PR-LIFECYCLE-BLOCKED)
        CLI-->>User: Exit 1 + deterministic diagnostic
    else Valid SDD state
        Core-->>CLI: PrLifecycleState
        CLI->>Core: formatPrLifecycleMarkdown(state) (sanitized fields)
        alt --update-file / --file provided
            CLI->>Core: syncPrLifecycleFile(rootDir, targetFile, state)
            Core->>FS: Confine path (realpathSync, win32 case-insensitive, lstatSync ancestor/leaf symlink walk, reject .git/ & non-files)
            Core->>Core: injectLifecycleIntoPrBody(original, block) (standalone-line markers outside fences, EOL-preserved)
            alt Path escape, missing target, or malformed/duplicated markers
                Core-->>CLI: throw PrLifecycleValidationError (PR-LIFECYCLE-BLOCKED)
                CLI-->>User: Exit 1 (target file untouched)
            else Valid & changed (or byte-identical no-op)
                Core->>FS: atomicWriteFile if changed
                Core-->>CLI: PrLifecycleSyncResult (PR-LIFECYCLE-SYNCED)
                CLI-->>User: Exit 0
            end
        else --stdin provided
            CLI->>Core: injectLifecycleIntoPrBody(stdinBody, block)
            alt Malformed/duplicated markers
                Core-->>CLI: throw PrLifecycleValidationError (PR-LIFECYCLE-BLOCKED)
                CLI-->>User: Exit 1
            else Valid merged PR body
                CLI-->>User: Emit full merged PR body (or JSON) + Exit 0
            end
        else default stdout / --json
            CLI-->>User: Emit lifecycle block Markdown or JSON + Exit 0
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
  readonly code:
    | 'PATH_TRAVERSAL'
    | 'TARGET_FILE_NOT_FOUND'
    | 'MISSING_SDD_STATE'
    | 'MALFORMED_MARKERS'
    | 'INVALID_OPTION';
  readonly lifecycleState = 'PR-LIFECYCLE-BLOCKED';
}
```

### 2.2 Pure Core Functions (`PrLifecycleCoreContract`)
1. `sanitizeLifecycleField(value: string): string`:
   - Strips `<`, `>`, `` ` ``, `\r`, `\n`, `|`, and ASCII control characters (`[\x00-\x1f\x7f]`), collapsing/normalizing whitespace so HTML comment delimiters (`<!--`, `-->`) and Markdown code fences (`` ``` ``) can **never** reassemble regardless of input nesting, and embedded SDD metadata cannot close `<!-- AI-SDLC-LIFECYCLE-END -->` or break Markdown tables.
2. `resolveActivePrLifecycleState(rootDir: string, options?: PrLifecycleSyncOptions): PrLifecycleState`:
   - Resolves the active change directory under `specs/changes/active/`:
     - If `options.change` is provided, matches exact directory name or `changeId` inside `handoff.yaml` (rejecting path traversal segments `..`, `/`, `\` in `options.change` with `INVALID_OPTION`).
     - Otherwise, prefers the active change whose directory or `changeId` matches the current git branch slug, or falls back to the sole active change directory if unambiguous. If none can be resolved or `handoff.yaml`/`tasks.md` is missing/unparseable, throws `PrLifecycleValidationError('MISSING_SDD_STATE')`.
   - Parses `handoff.yaml` (`changeId`, `id` -> `handoffId`, `subgraph.useCases`), `spec.md` frontmatter (`profile`, default `'minor'`), and `tasks.md` frontmatter (`tasks[]` statuses -> `completedTasksCount`, `totalTasksCount`, first non-`COMPLETED` task -> `activeTaskId`, or `'NONE'` when all tasks are completed or none exist yet).
   - Resolves working branch via `options.branch` or shell-free `execFileSync('git', ['branch', '--show-current'], { cwd: rootDir, shell: false })` (fallback `'detached-head'`).
   - Strictly validates `branch` and `activeTaskId` against safe allowlists before returning (and re-validates in `formatPrLifecycleMarkdown` as defense-in-depth):
     - `branch`: MUST match `/^[A-Za-z0-9._\/-]+$/`, MUST NOT contain `..`, and MUST NOT start with `-`. Rejects shell metacharacters or invalid refs with `PrLifecycleValidationError('INVALID_OPTION')`.
     - `activeTaskId`: MUST match `/^(TSK-[A-Za-z0-9-]+|NONE)$/` or be empty (`''`). Rejects shell metacharacters or invalid IDs with `PrLifecycleValidationError('INVALID_OPTION')`.
   - Infers `activePhase`, `checkpoint1Status`, `checkpoint2Status`, and `nextSpecialistRole` deterministically from task statuses when not explicitly overridden via options.
3. `formatPrLifecycleMarkdown(state: PrLifecycleState): string`:
   - Re-validates `state.branch` and `state.activeTaskId` against the allowlists above (`INVALID_OPTION` on failure) and passes all dynamic metadata fields through `sanitizeLifecycleField`.
   - Emits deterministic LF-normalized Markdown bounded by `PR_LIFECYCLE_START_TAG` and `PR_LIFECYCLE_END_TAG` with:
     - **Phase Progression Table** across all 8 canonical phases (`Step 0: Scope & Draft PR`, `Step 1: Product / Security / Privacy`, `Step 2: SDD & Technical Design`, `Checkpoint 1 + Human Gate 1`, `Step 4: Red QA (Failing Tests)`, `Step 5: Green & Refactor Dev`, `Checkpoint 2 (Pre-Merge Audit)`, `Step 6: Ready for Review & Integration`) showing `[x]` for completed phases, `[>]` for active phase, and `[ ]` for upcoming phases.
     - **Active Change Metadata Table**: `CHG-*`, `HOF-*`, `UC-*`, Friction Profile, Working Branch, Active Task (`TSK-*` or `NONE`), Task Progress (`X / Y`), Checkpoint 1 status, Checkpoint 2 status, Next Recommended Specialist Role.
     - **Self-Contained Cross-IDE / Cloud Agent Resumption Block**:
       - Copy-pasteable `bash` commands: `git fetch origin && git checkout <branch> && git pull --ff-only origin <branch>`.
       - When `activeTaskId` is a concrete `TSK-*` ID, emits `npx aisdlc context pack <activeTaskId>`; when `activeTaskId` is empty or `'NONE'` (no pending tasks yet or all tasks completed), gracefully omits the `context pack` invocation (emitting a comment `# No pending TSK-* — inspect tasks.md` instead of an invalid command).
       - Lists explicit on-disk specification paths (`specs/changes/active/<changeDir>/spec.md`, `design.md`, `tasks.md`, `handoff.yaml`) alongside optional MCP `get_active_handoff` so both MCP-enabled IDEs and CLI/cloud agents can resume directly from disk.
   - Zero volatile timestamps or dates so repeated runs against unchanged SDD state are byte-for-byte identical.
4. `injectLifecycleIntoPrBody(originalBody: string, lifecycleMarkdown: string): string`:
   - Scans `originalBody` line-by-line while tracking Markdown fenced code blocks (`` ``` `` / `~~~` opening and closing fences).
   - Matches `PR_LIFECYCLE_START_TAG` and `PR_LIFECYCLE_END_TAG` **strictly on standalone trimmed lines outside fenced code blocks** (inline mentions in prose, Markdown tables, or code examples are ignored and never trigger false `MALFORMED_MARKERS`).
   - If `startMatches.length === 0 && endMatches.length === 0`: prepends `${lifecycleMarkdown}\n\n${originalBody.trimStart()}` cleanly.
   - If `startMatches.length === 1 && endMatches.length === 1` and `startMatch.startOffset < endMatch.startOffset`: replaces strictly `[startMatch.startOffset, endMatch.endOffset)` with `lifecycleMarkdown`, preserving every byte outside the markers (`before` and `after`) verbatim.
   - Otherwise (unpaired, inverted `endOffset < startOffset`, or duplicated `> 1`): throws `PrLifecycleValidationError('MALFORMED_MARKERS')`.
5. `syncPrLifecycleFile(rootDir: string, targetFile: string, state: PrLifecycleState): PrLifecycleSyncResult`:
   - Enforces hardened workspace confinement & `.git/` protection:
     (a) Resolves `realRoot = fs.realpathSync(rootDir)` and `resolvedTarget = path.resolve(realRoot, targetFile)`, checking preliminary lexical containment (case-insensitive on `process.platform === 'win32'`) and rejecting any `.git` segment case-insensitively (`seg.toLowerCase() === '.git'`) with `PrLifecycleValidationError('PATH_TRAVERSAL')`.
     (b) Walks every path segment from `realRoot` down to the leaf using `fs.lstatSync` to reject symlinks (`lstat.isSymbolicLink()`) on **BOTH the leaf AND any ancestor directory inside `rootDir`** with `PrLifecycleValidationError('PATH_TRAVERSAL')`; if a confined segment does not exist (`ENOENT`), throws `PrLifecycleValidationError('TARGET_FILE_NOT_FOUND')` without creating arbitrary files.
     (c) Resolves `realTarget = fs.realpathSync(resolvedTarget)` and re-verifies containment within `realRoot` using case-insensitive path comparison on `win32`, AND rejects any path where any segment of the **canonicalized** relative path (`path.relative(realRoot, realTarget)`) matches `.git` case-insensitively (`seg.toLowerCase() === '.git'`) with `PrLifecycleValidationError('PATH_TRAVERSAL')`.
     (d) Validates `fs.lstatSync(realTarget).isFile()` — rejecting directories, FIFOs, sockets, and device nodes with `PrLifecycleValidationError('PATH_TRAVERSAL')`.
   - Detects the target file's existing EOL (`\r\n` if CRLF is present, else `\n`) and adapts the rendered lifecycle block's line endings to match the target file's EOL before running `injectLifecycleIntoPrBody` (while `formatPrLifecycleMarkdown` and stdout remain LF-normalized), ensuring byte-identical idempotency on both Windows and POSIX files.
   - Compares `updated` against original bytes, writes via `atomicWriteFile` only if `updated !== original`, and returns `PrLifecycleSyncResult`.

### 2.3 CLI Adapter (`PrLifecycleCliContract` — `packages/cli/src/commands/pr.ts`)
- Registers `program.command('pr').command('sync')` in `packages/cli/src/index.ts`:
  - `--change <id>`: Active change directory or `CHG-*` ID
  - `--phase <phase>`: Current lifecycle phase (`step-0|step-1|step-2|checkpoint-1|step-4|step-5|checkpoint-2|step-6`)
  - `--task <taskId>`: Active task ID override (`TSK-*` or `NONE`)
  - `--checkpoint1 <status>`: Checkpoint 1 status (`pending|passed|blocked`)
  - `--checkpoint2 <status>`: Checkpoint 2 status (`pending|passed|blocked`)
  - `--next-role <role>`: Next recommended specialist agent
  - `--branch <branch>`: Working branch override
  - `--stdin`: Read existing PR body from `stdin`, merge the lifecycle block via `injectLifecycleIntoPrBody`, and emit the full merged PR body to `stdout` (non-destructive GitHub PR update: `gh pr view --json body -q .body | aisdlc pr sync --stdin | gh pr edit --body-file -`)
  - `-u, --update-file <path>` / `-f, --file <path>`: Workspace PR body/template file to update in-place
  - `--json`: Output structured JSON (`PrLifecycleSyncResult`)
  - `-r, --root <path>`: Project root directory
- **Flag Precedence & Mutual Exclusion**:
  - Combining `--stdin` with `--update-file` or `--file` fails closed with `PrLifecycleValidationError('INVALID_OPTION')`.
  - Providing both `--update-file <a/>` and `--file <b/>` simultaneously with conflicting values fails closed with `PrLifecycleValidationError('INVALID_OPTION')`.
- `runPrSync(options: PrSyncCliOptions): boolean` returns `true` (exit 0) on `PR-LIFECYCLE-SYNCED` and `false` (exit 1) with deterministic stderr diagnostic on `PR-LIFECYCLE-BLOCKED`.

---

## 3. Error Handling, Guardrails & AST Quality Thresholds
- **Fail-Closed Guarantee (`LC-089`)**: Every validation failure (`PATH_TRAVERSAL`, `TARGET_FILE_NOT_FOUND`, `MISSING_SDD_STATE`, `MALFORMED_MARKERS`, `INVALID_OPTION`) throws `PrLifecycleValidationError` before any filesystem write occurs. Target files are never truncated or partially written.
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
| **1.1.0** | 2026-12-10 | agent-system-architect | Checkpoint 1 Remediation (Round 1): added `--stdin` non-destructive PR merge mode, hardened workspace confinement (ancestor/leaf `lstatSync` symlink walk, `win32` case-insensitive containment & `.git` check, `stat.isFile()`, `TARGET_FILE_NOT_FOUND`), non-reassembling sanitizer & `branch`/`activeTaskId` allowlists, standalone-line outside-fence marker matching, EOL preservation, and self-contained Cross-IDE resumption block | CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE |
