---
id: DSG-CHG-086
type: spec-design
change-id: CHG-086
title: "Technical Design: Blocking Mutation Testing Gate with Stryker (AISDLC007) and CI Ratchet"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-086"
architecture-component: "CMP-CORE"
architecture-components:
  - "CMP-CORE"
  - "CMP-CLI"
enclave: "SEC-ENC-DMZ"
status: draft
author: "agent-system-architect"
date: "2026-12-08"
contracts:
  - component: "CMP-CORE"
    interface: "MutationTestingGateContract"
    methods:
      - "verifyMutationGate"
      - "runStrykerMutation"
      - "parseStrykerMutationReport"
      - "writeMutationBaseline"
      - "writeQualityBaseline"
  - component: "CMP-CLI"
    interface: "CliVerifyMutationContract"
    methods:
      - "runVerifyMutation"
      - "runVerifyAll"
pdac-scope: cited
citations:
  - id: UC-086-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:f3fa7692d88689705f218b3633b6b44df466f9bb61ba51b008d279ef6e243239
  - id: BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
    digest: sha256:ccb92d91e25e0d4921a742e3594bf697ea9a21f5d39ee12043fbd53adddc2d46
  - id: TERM-086-MUTATION-SCORE-BASELINE
    digest: sha256:c6acee3fcc154f7dc920b02c5d218d535d40898fce31fe97586624144c6197db
  - id: TERM-086-INCREMENTAL-MUTATION-CACHE
    digest: sha256:d8f1a6a4fe6a8a3b3beb7feffdc3692176db9b7461073f47f8d29c0b00233124
  - id: LC-086-MUTATION-GATE-LIFECYCLE
    digest: sha256:a5c78608f86e7c0d1093dd3dbe941a4738ca0b12a199dbe66d11941eb5f3d698
  - id: FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:9f5e055d8765b7f5bcf44182c069fd2158b9f6947dffb3e09b8b5cc1300ec680
  - id: FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
    digest: sha256:43227f9e55894fd845fcb476710a4ea5265d8558490c14dab9056562ababb7ff
  - id: FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE
    digest: sha256:fb07910b584becec26c8cde60a523b75b0c44bae4d2a6fdd57d6b50222aa73a0
  - id: ABUSE-086-01-MUTATION-CLI-INJECTION-AND-PATH-TRAVERSAL
    digest: sha256:dff71657c587a3a7a49ea4589519a419d11cab6f2f2fa28b3573db06cb089208
  - id: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
    digest: sha256:b3001368dfebad4147fe18e23fff5777d71be2bede5a7b0ceeb161192637b5a0
  - id: CMP-CORE
    digest: sha256:3c0c86c308b888a0c7e8c773eb004744518a3f04bea34cb73d4668c2952caedc
  - id: CMP-CLI
    digest: sha256:557b6957fbf74aed73c0507e2c77424a1c3b9d49f5f7d147a108cb66056e5ea4
---

# Technical Design: CHG-086

## 1. Hexagonal Architecture Mapping, Zero Trust Enclave & AST Quality Decomposition
`CHG-086` spans `CMP-CORE` and `CMP-CLI` inside enclave `SEC-ENC-DMZ`, strictly following **Hexagonal Architecture (Ports & Adapters)**, **Simplicity First (YAGNI)**, and `quality-policy.yaml` AST thresholds (**Cyclomatic <= 10**, **Cognitive <= 15**, **Maintainability >= 50**, **Function Length <= 40 lines**). **Explicit Version Freeze**: NO version bump is permitted in root `package.json`, `packages/*/package.json`, or `.aisdlc.json`.

| Layer / Component | Target Module Paths | Surgical Responsibility |
| :--- | :--- | :--- |
| **Domain Core (`CMP-CORE`)** | `packages/core/src/types/index.ts`, `packages/core/src/verifiers/mutation-gate.ts`, `packages/core/src/verifiers/quality-gate.ts`, `packages/core/src/index.ts` | Extend `QualityPolicy` with `mutation_testing` and `QualityBaseline` with `mutation`; update `writeQualityBaseline` in `quality-gate.ts` to preserve any existing `mutation` block when writing AST violations; implement `verifyMutationGate`, `runStrykerMutation`, `parseStrykerMutationReport`, and `writeMutationBaseline` enforcing diagnostic code `AISDLC007`, shell-free process invocation (`shell: false`), workspace path confinement (`isSafeWithinRoot`/`realpathSync`/`lstatSync`), prototype-pollution-safe JSON parsing, finite `[0, 100]` score bounds, and ratchet evaluation. |
| **Driving CLI Adapter (`CMP-CLI`)** | `packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`, `package.json` | Expose `aisdlc verify mutation` (`runVerifyMutation`) with `--root`, `--policy`, `--baseline`, `--report`, `--config`, `--mutate`, `--incremental`, `--update-baseline`, `--ratchet`, `--run`, `--json`, `--format`; add `"verify:mutation": "tsx packages/cli/src/index.ts verify mutation"` to root `package.json`; integrate `AISDLC007` into `aisdlc verify all` (`runVerifyAll`) when `reports/mutation/mutation.json` exists or `--with-mutation` is passed (skipping Stryker execution otherwise so local `verify all` stays fast). |
| **Workspace Config, Licenses & CI** | `package.json` (`devDependencies`), `THIRD_PARTY_NOTICES.md`, `stryker.config.mjs`, `quality-policy.yaml`, `quality-baseline.json`, `.github/workflows/ci.yml` | Add `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` to root `devDependencies` (pre-audited 166/166 license compliant); regenerate `THIRD_PARTY_NOTICES.md`; author `stryker.config.mjs` targeting `packages/{core,cli,mcp}/src/**/*.ts` with `vitest` runner, `perTest` coverage, JSON/HTML/clear-text reporters, and `reports/mutation/stryker-incremental.json`; add `thresholds.mutation_testing` to `quality-policy.yaml`; register initial `mutation` baseline in `quality-baseline.json`; add `mutation-testing` job in `.github/workflows/ci.yml` (`--incremental` + `actions/cache@v4` on PRs; full run on `push` to `main`/`release/*`). |

### 1.1 Component & Sequence Diagrams (Mermaid)

```mermaid
flowchart LR
    subgraph DRIVING["Driving Adapters (CMP-CLI & CI)"]
        CLI["aisdlc verify mutation / aisdlc verify all"]
        CI[".github/workflows/ci.yml (mutation-testing job)"]
    end

    subgraph CORE["Domain Core (CMP-CORE)"]
        MG["verifiers/mutation-gate.ts (AISDLC007)"]
        QG["verifiers/quality-gate.ts (writeQualityBaseline / loadQualityPolicy)"]
        FS["utils/fs.ts (isSafeWithinRoot / safeRealpath)"]
    end

    subgraph INFRA["Workspace & Stryker Runtime"]
        STRYKER["stryker.config.mjs (@stryker-mutator/core + vitest-runner)"]
        REPORT["reports/mutation/mutation.json"]
        BASE["quality-baseline.json (violations + mutation)"]
        POLICY["quality-policy.yaml (thresholds.mutation_testing)"]
    end

    CI --> CLI
    CLI --> MG
    MG --> FS
    MG --> QG
    MG -->|"spawnSync shell:false"| STRYKER
    STRYKER --> REPORT
    MG --> REPORT
    MG --> BASE
    QG --> BASE
    QG --> POLICY
```

```mermaid
sequenceDiagram
    actor OP as ACT-HUMAN-ENGINEER / CI
    participant CLI as CMP-CLI (aisdlc verify mutation)
    participant MG as CMP-CORE (verifyMutationGate)
    participant FS as Path Confinement (isSafeWithinRoot + realpathSync)
    participant STRYKER as Stryker (shell: false)
    participant BASE as quality-baseline.json

    OP->>CLI: aisdlc verify mutation [--report | --incremental | --update-baseline | --ratchet]
    CLI->>MG: verifyMutationGate(options)
    MG->>FS: validate --policy, --report, --baseline, --config, policy.report_path inside realRoot (reject .., symlinks, /^\.git$/i)
    alt Path confinement or --mutate validation fails
        FS-->>MG: reject fail-closed (AISDLC007 -> GATE-BLOCKED)
    else Confined
        opt --run or no --report provided
            MG->>STRYKER: spawnSync(process.execPath, [confinedEntrypoint, 'run', resolvedConfig, ...], { shell: false })
            STRYKER-->>MG: writes reports/mutation/mutation.json
        end
        MG->>MG: parseStrykerMutationReport (throw on __proto__/constructor/prototype, scoredMutants > 0, finite [0, 100])
        MG->>BASE: read existing QualityBaseline (violations + mutation, fail-closed on invalid score)
        alt score < baseline.mutation.score (ratchetActive) OR score < min_mutation_score
            MG-->>CLI: success=false, code=AISDLC007 (GATE-BLOCKED, baseline untouched)
        else score >= floor
            opt --update-baseline
                MG->>BASE: same-dir temp file + direct fs.renameSync (no rmSync, no writeFileSync fallback)
            end
            MG-->>CLI: success=true, state=GATE-PASSED (exit 0)
        end
    end
```

---

## 2. Data Contracts and Interfaces

### 2.1 Core Types (`packages/core/src/types/index.ts`)
Extend `QualityPolicy` and `QualityBaseline` without breaking existing consumers:

```typescript
export interface MutationTestingPolicy {
  min_mutation_score?: number;
  break_on_regression?: boolean;
  report_path?: string;
  incremental?: boolean;
  packages?: string[];
}

// Added optional field on QualityPolicy:
// mutation_testing?: MutationTestingPolicy;

export interface MutationPackageBaseline {
  score: number;
  totalMutants: number;
}

export interface MutationBaseline {
  score: number;
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  totalMutants: number;
  packages?: Record<string, MutationPackageBaseline>;
  updatedAt: string;
}

// Added optional field on QualityBaseline:
// mutation?: MutationBaseline;
```

### 2.2 Mutation Gate Engine (`packages/core/src/verifiers/mutation-gate.ts`)
```typescript
export interface MutationGateOptions {
  rootDir?: string;
  policyPath?: string;
  baselinePath?: string;
  reportPath?: string;
  configPath?: string;
  mutate?: string;
  incremental?: boolean;
  updateBaseline?: boolean;
  ratchet?: boolean;
  run?: boolean;
}

export interface MutationDiagnostic {
  code: 'AISDLC007';
  severity: 'error' | 'warning';
  message: string;
  packageName?: string;
  currentScore?: number;
  baselineScore?: number;
  minScore?: number;
  delta?: number;
}

export interface MutationGateResult {
  success: boolean;
  gate: 'AISDLC007';
  state: 'GATE-PASSED' | 'GATE-BLOCKED' | 'SKIPPED';
  score: number;
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  compileError: number;
  ignored: number;
  totalMutants: number;
  packages: Record<string, MutationPackageBaseline>;
  baselineScore?: number;
  minMutationScore?: number;
  ratchetActive: boolean;
  baselineUpdated: boolean;
  reportPath: string;
  diagnostics: MutationDiagnostic[];
}

export function runStrykerMutation(options: MutationGateOptions): { ok: boolean; exitCode: number; error?: string };
export function parseStrykerMutationReport(rawJson: string): MutationBaseline & { compileError: number; ignored: number };
export function writeMutationBaseline(baselineFile: string, rootDir: string, mutation: MutationBaseline): QualityBaseline;
export function verifyMutationGate(options?: MutationGateOptions): MutationGateResult;
```

### 2.3 Non-Destructive Baseline Preservation (`packages/core/src/verifiers/quality-gate.ts`)
- Update `writeQualityBaseline(baselineFile, entries)` to read any pre-existing `quality-baseline.json` (using safe JSON parsing that throws on `__proto__`, `constructor`, or `prototype` keys) and preserve `existing.mutation` on the newly written `QualityBaseline` object when present.
- Symmetrically, `writeMutationBaseline(baselineFile, rootDir, mutation)` reads the existing `quality-baseline.json` and preserves `version`, `generatedAt`, `totalViolations`, and `violations[]` verbatim while updating only `mutation`.
- **Strict Atomic Write Contract (`writeQualityBaseline` & `writeMutationBaseline`)**: Both functions MUST write to a unique temp file in the same directory as `baselineFile` and atomically swap via direct `fs.renameSync(tmpFile, baselineFile)` with **NO prior `fs.rmSync`** and **NO direct `fs.writeFileSync(baselineFile, ...)` fallback** (cleaning up only the temp file on failure so existing AST violations are never partially truncated or lost, satisfying `SB-086-FAIL-3`).
- Update `loadQualityPolicy` in `quality-gate.ts` to parse `thresholds.mutation_testing` (`min_mutation_score`, `break_on_regression`, `report_path`, `incremental`, `packages`) into `policy.mutation_testing`.

### 2.4 CLI Subcommand & `verify all` Integration (`packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`)
- **Subcommand**: `aisdlc verify mutation`
  - Options: `--root <dir>`, `--policy <path>`, `--baseline <path>`, `--report <path>`, `--config <path>`, `--mutate <glob>`, `--incremental`, `--update-baseline`, `--ratchet`, `--run`, `--json`, `--format <text|json>`.
  - Execution semantics: If `--report <path>` is explicitly provided and `--run` is NOT set, evaluate the existing report directly without spawning Stryker; otherwise execute `runStrykerMutation` and evaluate the resulting report.
  - Root `package.json` script: `"verify:mutation": "tsx packages/cli/src/index.ts verify mutation"`.
- **`aisdlc verify all` integration**:
  - Add `--with-mutation` flag to `aisdlc verify all`.
  - Evaluate `AISDLC007` when `reports/mutation/mutation.json` (or `policy.mutation_testing.report_path`) already exists on disk OR when `--with-mutation` is passed.
  - When neither condition holds, skip spawning Stryker and report `AISDLC007` as `SKIPPED` so default local `aisdlc verify all` stays fast.

### 2.5 Stryker Config, Policy & CI Workflow
- **`stryker.config.mjs`**:
  - `testRunner: 'vitest'`, `coverageAnalysis: 'perTest'`
  - `mutate`: `['packages/core/src/**/*.ts', 'packages/cli/src/**/*.ts', 'packages/mcp/src/**/*.ts', '!**/*.d.ts', '!**/*.spec.ts', '!**/*.test.ts']`
  - `reporters: ['json', 'html', 'clear-text']`
  - `jsonReporter: { fileName: 'reports/mutation/mutation.json' }`
  - `htmlReporter: { fileName: 'reports/mutation/mutation.html' }`
  - `incrementalFile: 'reports/mutation/stryker-incremental.json'`
- **`quality-policy.yaml`**:
  - Add `thresholds.mutation_testing`: `min_mutation_score`, `break_on_regression: true`, `report_path: "reports/mutation/mutation.json"`, `incremental: true`, `packages: ["packages/core", "packages/cli", "packages/mcp"]`.
- **`.github/workflows/ci.yml`**:
  - Add `'release/*'` to `on.push.branches` in `.github/workflows/ci.yml` so protected release branches trigger the full mutation suite.
  - Add dedicated `mutation-testing` job:
    - On `pull_request`: configure `actions/cache@v4` for `reports/mutation/stryker-incremental.json` with:
      - `key: stryker-incremental-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml', 'stryker.config.mjs', 'vitest.config.*') }}-${{ github.ref_name }}-${{ github.sha }}`
      - `restore-keys:`
        - `stryker-incremental-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml', 'stryker.config.mjs', 'vitest.config.*') }}-${{ github.ref_name }}-`
        - `stryker-incremental-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml', 'stryker.config.mjs', 'vitest.config.*') }}-`
      - Execute `pnpm run verify:mutation -- --incremental --ratchet`.
    - On `push` to `main` / `release/*`: run full mutation suite without `--incremental` (`pnpm run verify:mutation -- --ratchet`) to guarantee complete protected-branch coverage.

---

## 3. Error Handling and Security Mitigation Protocols (`SEC-REQ-086-01`)
1. **Windows-Safe Shell-Free Execution & Argument Allowlist (`CWE-78`, `CVE-2024-27980`)**:
   - Spawn `process.execPath` (`node`) directly with the workspace-confined JS entrypoint `node_modules/@stryker-mutator/core/bin/stryker` and `shell: false` (never `.bin/stryker`, `.cmd`, `npx`, `execSync`, or shell strings).
   - Pass the validated config path as a positional argument (`['run', resolvedConfig, ...]`, never `--config`).
   - Validate `--mutate` by checking `/^[A-Za-z0-9_./*?,!{}\-]+$/` (rejecting NUL bytes, control chars, shell metacharacters, quotes, backslashes), splitting on `,`, stripping any optional leading `!`, and rejecting any segment that is empty, starts with `-` or `/`, or contains `..` path segments.
2. **Canonical Workspace Path Confinement (`CWE-22`, `CWE-59`)**:
   - Confine `--policy`, `--report`, `--baseline`, `--config`, and `policy.mutation_testing.report_path` against `realRoot = fs.realpathSync(rootDir)` using case-insensitive prefix comparison on `win32` (validating the nearest existing ancestor via `realpathSync`/`lstatSync` for non-existent write targets).
   - Enforce `.git` exclusion by inspecting canonical `path.relative(realRoot, realTarget)` segments case-insensitively (`/^\.git$/i`), failing closed (`GATE-BLOCKED`, `AISDLC007`) before any read or write.
3. **Prototype-Pollution Defense, Exact Score Formula & Ratchet Precedence (`CWE-20`, `CWE-1321`)**:
   - Both Stryker report JSON parsing and `quality-baseline.json` parsing MUST throw (fail-closed `GATE-BLOCKED`, `AISDLC007`) whenever `__proto__`, `constructor`, or `prototype` appears as an own property key at any depth.
   - Validate `files` is a non-null plain object and every mutant entry has a valid known Stryker status (`Killed`, `Survived`, `Timeout`, `NoCoverage`, `CompileError`, `RuntimeError`, `Ignored`, `Pending`).
   - **Exact Score Formula**: `scoredMutants = killed + timeout + survived + noCoverage`, `score = (killed + timeout) / scoredMutants * 100` (`RuntimeError`, `CompileError`, `Ignored`, and `Pending` are excluded from the denominator). If `scoredMutants === 0`, fail closed with `GATE-BLOCKED` (`AISDLC007`).
   - Validate both computed `score` and any present `baseline.mutation.score` satisfy `typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100` (a present but non-finite or out-of-range `baseline.mutation.score` MUST fail closed `GATE-BLOCKED`, never silently bypass).
   - **Ratchet Precedence**: `ratchetActive = options.ratchet === false ? false : Boolean(options.ratchet || policy.ratchet_mode || policy.mutation_testing?.break_on_regression)`.
4. **AST Complexity Decomposition**:
   - Decompose `mutation-gate.ts` into small cohesive pure helpers (`validateMutateGlob`, `assertConfinedWorkspacePath`, `safeParseJsonObject`, `tallyFileMutants`, `computeMutationScore`, `evaluateMutationRatchet`, `writeMutationBaseline`, `runStrykerMutation`, `verifyMutationGate`), keeping every function CC <= 10, Cognitive <= 15, LOC <= 40, Maintainability >= 50.

---

## 4. License Policy Compliance (`license-policy.yaml`)
`@stryker-mutator/core` and `@stryker-mutator/vitest-runner` (both `Apache-2.0`) and all 166 transitive dependencies have been audited with 100% compliance against `license-policy.yaml`. `THIRD_PARTY_NOTICES.md` will be regenerated via `aisdlc verify licenses --notices THIRD_PARTY_NOTICES.md` in `TSK-086-03`.

---

## 5. Revision History

| Version | Date | Author | Change Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-08 | agent-system-architect | Complete technical design, contracts, security mitigations, and CI architecture for CHG-086 | CHG-086 |
