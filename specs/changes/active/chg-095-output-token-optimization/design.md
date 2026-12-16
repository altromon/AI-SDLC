---
id: DSG-CHG-095-OUTPUT-TOKEN-OPTIMIZATION
type: spec-design
change-id: CHG-095-OUTPUT-TOKEN-OPTIMIZATION
title: "Technical Design: Output Token Optimization across Rules, SDD Templates, and CLI"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-095-OUTPUT-TOKEN-OPTIMIZATION"
architecture-component: "CMP-095-OUTPUT-TOKEN-OPTIMIZATION"
enclave: "SEC-ENC-DMZ"
status: draft
pdac-scope: cited
contracts:
  - component: "CMP-095-OUTPUT-TOKEN-OPTIMIZATION"
    interface: "TargetedQualityGate"
    methods:
      - "resolveTargetedQualityFiles"
      - "verifyQualityGate"
      - "runVerifyQuality"
  - component: "CMP-095-OUTPUT-TOKEN-OPTIMIZATION"
    interface: "LeanSddScaffolding"
    methods:
      - "scaffoldSddChange"
  - component: "CMP-095-OUTPUT-TOKEN-OPTIMIZATION"
    interface: "CrossIdeAgentTemplates"
    methods:
      - "renderAntigravityAgentFile"
      - "renderClaudeAgentFile"
      - "renderCopilotAgentFile"
      - "renderCursorAgentFile"
citations:
  - id: UC-095-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:0d8a51ac746440bd6ac4b29fdea2ad79e18eca0d827fcd00dd58efeefd1aaea3
    comment: Primary use case.
  - id: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
    digest: sha256:0d72013d6c8abc2f26c6652341aa8d05e4fa27feba0b2d2fb79a74edc20815b2
    comment: Functional requirements (cited by ID).
  - id: SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:7c3027d42e8bc33088566e3fe99ad30e1aed4f94861d6619d5485d6fdc681fda
    comment: Nominal behaviour contract.
  - id: SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
    digest: sha256:def291d27443255886a3a50c7b53c3360b0434cce32c9a7c7c52356658dd37a3
    comment: Fail-closed confinement and violation contract.
  - id: CMP-095-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:fde37bf41a81f0ba9cb0233061fd442fe13af929e7f1cd251876243cb4076f66
    comment: Implementing architecture component.
---

# Technical Design: CHG-095-OUTPUT-TOKEN-OPTIMIZATION

## 1. Architectural Mapping & Target Files
Maps to `CMP-095-OUTPUT-TOKEN-OPTIMIZATION` (child of `CMP-CORE`, enclave `SEC-ENC-DMZ`), satisfying `FR-095-OUTPUT-TOKEN-OPTIMIZATION-001` (`SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION`, `SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS`):

| Lever | Target Files | Responsibility |
| :--- | :--- | :--- |
| 1. Rules & Multi-IDE Templates | `packages/core/src/init/agent-templates.ts`, `.agent/rules/ai-sdlc-{testing,specs,code}.md`, `.agent/agents/agent-{qa-engineer,developer,auditor,adversary}.md`, `.agent/skills/aisdlc-increment/SKILL.md` (+ `aisdlc sync` targets `.claude/`, `.cursor/`, `.github/`) | QA/Dev non-overlapping test ownership, parameterized test matrices, deduplicated `agent-developer` directives, surgical `edit_file` rule, compact tabular audit reports. |
| 2. Lean SDD Templates & Scaffold | `templates/sdd/{proposal,spec,design,tasks}.template.md`, `packages/core/src/adapters/sdd/scaffold.ts` | Citation-by-ID skeletons, contract-only `design.md` (forbid full implementation code blocks), `patch` profile sizing (`<= 2` files). |
| 3. Targeted Quality Gate CLI | `packages/core/src/types/index.ts`, `packages/core/src/verifiers/quality-gate.ts`, `packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts` | `--files <paths...>` option, workspace confinement validation, per-file AST analysis skipping unrelated files. |

```mermaid
sequenceDiagram
    participant Agent as ACT-AI-AGENT
    participant CLI as aisdlc verify quality --files
    participant Core as quality-gate.ts
    Agent->>CLI: --files <p1> <p2>
    CLI->>Core: verifyQualityGate({ rootDir, files })
    Core->>Core: resolveTargetedQualityFiles(rootDir, files)
    alt Traversal or Missing Target
        Core-->>CLI: fail-closed targetErrors (success=false)
        CLI-->>Agent: exit 1 + deterministic diagnostic
    else Valid Confined Files
        Core->>Core: evaluateFileQuality(file) for each target
        Core-->>CLI: QualityGateResult (totalFiles = files.length)
        CLI-->>Agent: exit 0 (pass) or exit 1 (AST violation)
    end
```

## 2. Contracts & Signatures (Contract-First — No Full Implementations)

### 2.1 Targeted Quality Gate (`@aisdlc/core` & `@aisdlc/cli`)
- `QualityGateOptions` (`packages/core/src/types/index.ts`):
  - Add optional `files?: string[]` (relative or absolute paths confined to `rootDir`).
- `QualityGateResult` (`packages/core/src/types/index.ts`):
  - Add optional `targetErrors?: string[]` for fail-closed confinement/missing-file diagnostics.
- `resolveTargetedQualityFiles(rootDir: string, files: string[], supportedExtensions: readonly string[]): { resolvedFiles: string[]; errors: string[] }` (`packages/core/src/verifiers/quality-gate.ts`):
  - Normalizes each entry (supports comma-separated or repeated args) and strips whitespace. If normalization yields 0 non-empty entries (e.g. `[]` or `["", " , "]`), returns `{ resolvedFiles: [], errors: ['TARGET_FILES_EMPTY: --files requires at least one valid workspace file path'] }`.
  - Explicitly rejects `\0` null bytes, UNC paths (`\\server\share` / `//server/share`), and cross-drive or drive-relative Windows paths (`D:foo.ts`) with `PATH_OUTSIDE_WORKSPACE`.
  - Computes `realRoot = fs.realpathSync(rootDir)` and validates lexical confinement (`isWithinRealRoot` with Windows case-insensitive comparison, reusing the pattern in `packages/core/src/verifiers/mutation-runner.ts:156-206`) **before** any `lstatSync`/`realpathSync` call so out-of-workspace probes never leak filesystem existence.
  - Checks existence (`TARGET_FILE_NOT_FOUND`), resolves `fs.realpathSync` and re-validates `isWithinRealRoot` (rejecting symlink/junction escapes with `PATH_OUTSIDE_WORKSPACE`), verifies `stat.isFile()` (`TARGET_NOT_A_FILE`), verifies extension against `supportedExtensions` (`TARGET_FILE_UNSUPPORTED`), and deduplicates resolved paths.
- `verifyQualityGate(options: QualityGateOptions): QualityGateResult`:
  - When `options.files !== undefined`:
    - If `options.updateBaseline` is truthy, fails closed immediately with `success: false`, `totalFiles: 0`, `targetErrors: ['TARGETED_BASELINE_UPDATE_FORBIDDEN: --files cannot be combined with --update-baseline']`, performing zero writes to `quality-baseline.json`.
    - Calls `resolveTargetedQualityFiles(rootDir, options.files, policy.supported_extensions)`. Never falls back to full-repo scan when `options.files !== undefined`.
    - If `errors.length > 0`, returns immediately with `success: false`, `totalFiles: 0`, `targetErrors: errors` without scanning workspace directories.
    - Otherwise scans ONLY `resolvedFiles` (surfacing parse errors as `TARGET_FILE_PARSE_ERROR` in `targetErrors` rather than silently returning `totalFunctions: 0, success: true`) and skips workspace-wide coverage/UI scans unless `options.requireCoverageReport === true`.
  - Full CI `verify:all` / `verify:quality` MUST never pass `--files`.
- `QualityVerifyOptions` (`packages/cli/src/commands/verify.ts`):
  - Add optional `files?: string[]`; forward to `verifyQualityGate`; print/emit `targetErrors` in console and JSON (`metric: 'target'`).
- CLI flag (`packages/cli/src/index.ts`):
  - `aisdlc verify quality --files <paths...>` (variadic option accepting space- or comma-separated paths).

### 2.2 Lean SDD Scaffolding (`packages/core/src/adapters/sdd/scaffold.ts` & `templates/sdd/`)
- `scaffoldSddChange(options: SddChangeScaffoldOptions): SddChangeScaffoldResult`:
  - Emits compact `proposal.md`, `spec.md`, `design.md`, and `tasks.md` citing upstream IDs (`UC-*`, `FR-*`, `SB-*`, `SEC-REQ-*`) deterministically in frontmatter and body references without duplicating upstream prose or embedding full code blocks in `design.md`.
  - Documents `patch` profile sizing (`<= 2` files) in `templates/sdd/` and SDD rules.

### 2.3 Cross-IDE Templates (`packages/core/src/init/agent-templates.ts`)
- `STARTER_ANTIGRAVITY_TESTING_RULES`, `STARTER_CURSOR_TESTING_RULES`, `STARTER_ANTIGRAVITY_SPECS_RULES`, `STARTER_ANTIGRAVITY_CODE_RULES`, `STARTER_CURSOR_QUALITY_RULES`, `SPECIALIZED_AGENT_TEMPLATES`, `LIFECYCLE_SKILL_TEMPLATES`:
  - Synchronized via `aisdlc sync` so `.agent/`, `.claude/`, `.cursor/`, and `.github/` maintain parity with zero duplicate directives.

## 3. Security & Error-Handling Invariants
- **Workspace Path Confinement (`SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS`)**: Every path in `--files` MUST reject `\0` null bytes, UNC paths, and cross-drive/drive-relative paths, pass lexical `isWithinRealRoot` (Windows case-insensitive, matching `mutation-runner.ts:156-206`) **before** `lstatSync`/`realpathSync`, and pass post-`realpathSync` confinement (blocking symlinks/junctions escaping `realRoot`). Violations MUST fail closed (`exitCode: 1`, zero disk mutations) with deterministic codes: `TARGET_FILES_EMPTY`, `PATH_OUTSIDE_WORKSPACE`, `TARGET_FILE_NOT_FOUND`, `TARGET_NOT_A_FILE`, `TARGET_FILE_UNSUPPORTED`, or `TARGET_FILE_PARSE_ERROR`.
- **Baseline Integrity Guard**: Combining `--files` (`options.files !== undefined`) with `--update-baseline` (`options.updateBaseline === true`) is strictly forbidden and MUST fail closed (`exitCode: 1`, `TARGETED_BASELINE_UPDATE_FORBIDDEN`) with zero writes to `quality-baseline.json`.
- **Zero Governance Regression**: Omitting `--files` preserves full workspace quality gate behaviour identically; full CI `verify:all` / `verify:quality` MUST never pass `--files`.

## 4. License Policy Compliance (`license-policy.yaml`)
- Zero new third-party dependencies introduced.

## 5. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-16 | agent-system-architect | Lean contract-first technical design | CHG-095-OUTPUT-TOKEN-OPTIMIZATION |
