---
id: DSG-CHG-087
type: spec-design
change-id: CHG-087
title: "Technical Design: Polyglot Mutation Testing Engines for Gate AISDLC007"
version: "1.1.0"
schema-version: "1.0"
handoff: "HOF-CHG-087"
architecture-component: "CMP-CORE"
architecture-components:
  - "CMP-CORE"
  - "CMP-CLI"
enclave: "SEC-ENC-DMZ"
status: draft
author: "agent-system-architect"
date: "2026-12-10"
contracts:
  - component: "CMP-CORE"
    interface: "PolyglotMutationNormalizerContract"
    methods:
      - "assertValidMutationEngineId"
      - "normalizeMutationReport"
      - "parsePitestXmlReport"
      - "parseMutmutReport"
      - "parseCargoMutantsReport"
      - "parseGremlinsReport"
  - component: "CMP-CORE"
    interface: "PolyglotMutationRunnerContract"
    methods:
      - "detectMutationEngines"
      - "detectMutationEngineTargets"
      - "resolveMutationEngineReportPath"
      - "resolveSafeMutationBinary"
      - "buildSafeMutationEnvironment"
      - "probeMutationEngineAvailability"
      - "runMutationEngine"
  - component: "CMP-CORE"
    interface: "PerEngineMutationRatchetContract"
    methods:
      - "shouldRunMutationEngine"
      - "validatePerEngineBaselines"
      - "verifyMutationGate"
      - "resolveEngineBaselineScore"
      - "writePerEngineMutationBaseline"
      - "MutationToolsHealthCheck.inspect"
  - component: "CMP-CLI"
    interface: "CliPolyglotVerifyMutationContract"
    methods:
      - "runVerifyMutation"
      - "evaluateConditionalMutationGate"
      - "runDoctor"
pdac-scope: cited
citations:
  - id: UC-087-POLYGLOT-MUTATION-ENGINES
    digest: sha256:1d6d5101fbc4f6d661dcb83f7ab78d474f0ccf5cefbb7077319f5ca9e827c53f
  - id: BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
    digest: sha256:a1932f7703c3eda0ee3cd2a1166b99818b998d9692bda4479eca26b9f37e4e9a
  - id: TERM-087-MUTATION-ENGINE
    digest: sha256:18446030d5fccdbcb174e81066f4e9896b93c98b96b1cc79a70c2fe0703a3539
  - id: TERM-087-PER-ENGINE-MUTATION-BASELINE
    digest: sha256:f552a9656b6b1bcd946f741f1fe1cadc870a922a9d1e3e16b9093fd0a5b2d64f
  - id: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
    digest: sha256:7e6d958cfb1bb6b42b50cdfb6a0d0840b4cdf82f85aa4bf7e1afc3c93b68746b
  - id: FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
    digest: sha256:5dafbe4810837d13320a29cd734d5d758e5cccd023a796f508f57a47d6fc8532
  - id: FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
    digest: sha256:9c94b73ed50648a6ea537940fa81146e6c573c601f3f858e5602652b86cd2119
  - id: ABUSE-087-01-POLYGLOT-RUNNER-INJECTION-AND-PATH-ESCAPE
    digest: sha256:e8c39077dd59a1defac6417872f2bb45ede86fe7c9eb5e07d4c1760dae8d34aa
  - id: ABUSE-087-02-POLYGLOT-REPORT-XXE-DOS-AND-RATCHET-POLLUTION
    digest: sha256:dd85e3e6fcfe6b8d3c8008f43529c1fb15a26be041be642341da199c97c87ec4
  - id: SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
    digest: sha256:f852851a3a5d132929f42ea1ff1dd1a93bedb417559aab3f93bcd76de1c76635
  - id: SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
    digest: sha256:67f7cd4d5ac0e7c88453c4ec770ff6c64c6345d3249c29fa95b1892f605c894f
  - id: CMP-CORE
    digest: sha256:7c477c019f607b9a9e253f82e1d5a8a7f4fc885d6884922210f040eade346b0e
  - id: CMP-CLI
    digest: sha256:d56c75c61369bf447b456f8918ca675307753e5d4804787c469a626e619d255a
---

# Technical Design: CHG-087

## 1. Hexagonal Architecture Mapping, Zero Trust Enclave & AST Quality Decomposition
`CHG-087` extends `CMP-CORE` and `CMP-CLI` inside enclave `SEC-ENC-DMZ`, strictly adhering to **Hexagonal Architecture (Ports & Adapters)**, **Simplicity First (YAGNI)** (plain cohesive functions + static engine registry table, zero speculative abstractions), and `quality-policy.yaml` AST limits (**Cyclomatic <= 10**, **Cognitive <= 15**, **Maintainability >= 50**, **Function Length <= 40 lines**). **Explicit Version Freeze**: NO version bump is permitted in root `package.json`, `packages/*/package.json`, or `.aisdlc.json`.

| Layer / Component | Target Module Paths | Surgical Responsibility |
| :--- | :--- | :--- |
| **Domain Core Types (`CMP-CORE`)** | `packages/core/src/types/index.ts`, `packages/core/src/types/doctor.ts` | Define closed `MUTATION_ENGINE_IDS` union (`MutationEngineId`), `MutationEngineTarget`, `PerEngineMutationBaseline`, `MutationReportSummary extends PerEngineMutationBaseline`, optional legacy top-level fields + `engines?` on `MutationBaseline`, `MutationEngineResult`, optional `MutationGateOptions.engine`, optional `MutationDiagnostic.engine`, optional `MutationGateResult.engines`, and `'mutation_tools'` `DiagnosticCategory`. |
| **Polyglot Normalizers (`CMP-CORE`)** | `packages/core/src/verifiers/mutation-normalizers.ts` | Pure, zero-dependency, deterministic report normalizers for all 6 engines (`stryker-js`, `stryker-net`, `pitest`, `mutmut` JSON + CLI text, `cargo-mutants`, `gremlins`), pre-read `statSync` regular-file + 50 MB size guard (`readConfinedMutationReport`), linear ReDoS-free XXE-free PITest XML scanner, prototype-safe JSON parsing and `ReadonlyMap` status tables, strict finite non-negative integer count validation, and unified `score = (killed + timeout) / scoredMutants * 100` computation. |
| **Polyglot Runner & Stack Detector (`CMP-CORE`)** | `packages/core/src/verifiers/mutation-runner.ts` | Prototype-safe `ReadonlyMap` `MUTATION_ENGINE_REGISTRY` (`id -> markers, executable, static args, acceptableExitCodes, default report path(s), install remediation`), shallow workspace-confined symlink-safe `detectMutationEngineTargets` / `detectMutationEngines` tracking confined `stackRoot` per engine, filtered confined timestamped report discovery (`resolveMutationEngineReportPath`), hardened `resolveSafeMutationBinary` (case-insensitive Windows `PATH`, `realpathSync` on both dir and binary, `.exe`-only, zero `.cmd`/`.bat`/`.ps1`/`.com`/workspace shims), dedicated `buildSafeMutationEnvironment` (strips all `PATH` subdirs inside `realRoot` and omits `ComSpec`/`COMSPEC`), bounded `probeMutationEngineAvailability`, and shell-free `runMutationEngine` with freshness check. |
| **Per-Engine Ratchet & Gate Orchestrator (`CMP-CORE`)** | `packages/core/src/verifiers/mutation-gate.ts`, `packages/core/src/index.ts` | Preserve all CHG-086 exports intact; enforce deterministic 3-state `shouldRunMutationEngine` execution matrix; fail closed on 0 detected stacks; strictly validate baseline schema (`validatePerEngineBaselines`) and detect conflicting legacy vs per-engine `stryker-js` scores (`resolveEngineBaselineScore`); evaluate ALL selected engines purely before performing ONE single atomic post-loop `writePerEngineMutationBaseline` only when ALL pass and `--update-baseline` is true. |
| **Doctor Availability Check (`CMP-CORE`)** | `packages/core/src/doctor/mutation-tools-check.ts`, `packages/core/src/doctor/doctor-service.ts`, `packages/core/src/doctor/index.ts` | Add `MutationToolsHealthCheck` (`category: 'mutation_tools'`) using exact `detectMutationEngineTargets` parity and `probeMutationEngineAvailability` (bounded `timeout`, `windowsHide: true`, `maxBuffer: 64 * 1024`, `shell: false`, trusted `PATH`) and reporting missing tools at non-blocking `'warn'` severity with the exact same remediation string as `AISDLC007`. |
| **Driving CLI Adapter (`CMP-CLI`)** | `packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts` | Add `--engine <stryker-js\|stryker-net\|pitest\|mutmut\|cargo-mutants\|gremlins>` to `aisdlc verify mutation`, render per-engine scores/baselines/verdicts in both text and `--json` outputs (preserving all CHG-086 top-level fields), and update `evaluateConditionalMutationGate` in `aisdlc verify all` (`--with-mutation` forces `run: true`; default `verify all` evaluates ONLY engines whose confined default native report already exists with `run: false`, or returns `SKIPPED` when zero reports exist). |

### 1.1 Component & Sequence Diagrams (Mermaid)

```mermaid
flowchart LR
    subgraph DRIVING["Driving Adapters (CMP-CLI)"]
        CLI_MUT["aisdlc verify mutation [--engine] [--report] [--run]"]
        CLI_ALL["aisdlc verify all [--with-mutation]"]
        CLI_DOC["aisdlc doctor"]
    end

    subgraph CORE["Domain Core (CMP-CORE)"]
        MG["verifiers/mutation-gate.ts (Orchestrator & Per-Engine Ratchet)"]
        MR["verifiers/mutation-runner.ts (Static Registry, Stack Detector & Safe Runner)"]
        MN["verifiers/mutation-normalizers.ts (6 Deterministic Normalizers + XXE-Free XML)"]
        DOC["doctor/mutation-tools-check.ts (mutation_tools category)"]
        QG["verifiers/quality-gate.ts (quality-policy.yaml & atomic baseline preservation)"]
    end

    subgraph INFRA["Workspace & Host Toolchain"]
        REPORTS["Native Engine Reports (JSON / mutations.xml)"]
        BASE["quality-baseline.json (violations + mutation.engines.*)"]
        PATH["Trusted System PATH Binaries (shell: false, no shims)"]
    end

    CLI_MUT --> MG
    CLI_ALL --> MG
    CLI_DOC --> DOC
    DOC --> MR
    MG --> MR
    MG --> MN
    MG --> QG
    MR -->|"spawnSync shell:false"| PATH
    PATH --> REPORTS
    MN --> REPORTS
    MG --> BASE
    QG --> BASE
```

```mermaid
sequenceDiagram
    actor OP as ACT-HUMAN-ENGINEER / CI
    participant CLI as CMP-CLI (aisdlc verify mutation)
    participant MG as CMP-CORE (verifyMutationGate)
    participant MR as CMP-CORE (mutation-runner)
    participant MN as CMP-CORE (mutation-normalizers)
    participant BASE as quality-baseline.json

    OP->>CLI: aisdlc verify mutation [--engine id] [--report path] [--run] [--update-baseline]
    CLI->>MG: verifyMutationGate(options)
    MG->>MN: assertValidMutationEngineId(options.engine) [closed 6-engine allowlist]
    alt Unknown or crafted --engine
        MN-->>MG: throw AISDLC007 (lists 6 valid ids -> GATE-BLOCKED)
    else Valid or omitted
        MG->>MR: resolveTargetEngines (explicit --engine | --report -> stryker-js | detectMutationEngineTargets)
        alt No stacks detected & no --engine
            MR-->>MG: fail closed AISDLC007 suggesting --engine <id> (GATE-BLOCKED)
        else 1..N engine targets selected (each with confined stackRoot)
            MG->>BASE: readExistingQualityBaseline + validatePerEngineBaselines
            loop Each target { engine, stackRoot } in canonical MUTATION_ENGINE_IDS order (pure evaluation, no writes)
                MG->>MR: resolveMutationEngineReportPath(engine, realRoot, stackRoot, policy)
                opt shouldRunMutationEngine(options, defaultReportExists) == true
                    MG->>MR: runMutationEngine(engine, realRoot, options, stackRoot) [trusted PATH, sanitized env, shell:false, exit-code + mtime freshness check]
                end
                MG->>MN: readConfinedMutationReport (statSync isFile + <=50MB) + normalizeMutationReport(engine, rawContent)
                MG->>BASE: resolveEngineBaselineScore(validatedMutation, engine) [conflict check + engines.<id> / stryker-js legacy fallback]
                MG->>MG: evaluateMutationThresholds(summary, ratchetActive, engineBaseline, minScore)
            end
            alt Any engine blocked
                MG-->>CLI: success=false, state=GATE-BLOCKED, engines[] (baseline completely untouched)
            else All engines passed
                opt --update-baseline
                    MG->>BASE: single atomic writePerEngineMutationBaseline (same-dir temp + fs.renameSync, preserves violations & sibling engines)
                end
                MG-->>CLI: success=true, state=GATE-PASSED, engines[] (exit 0)
            end
        end
    end
```

---

## 2. Data Contracts and Interfaces

### 2.1 Core Types (`packages/core/src/types/index.ts` & `packages/core/src/types/doctor.ts`)

```typescript
export const MUTATION_ENGINE_IDS = [
  'stryker-js',
  'stryker-net',
  'pitest',
  'mutmut',
  'cargo-mutants',
  'gremlins',
] as const;

export type MutationEngineId = (typeof MUTATION_ENGINE_IDS)[number];

export interface MutationEngineTarget {
  engine: MutationEngineId;
  stackRoot: string; // canonical workspace-confined directory owning this stack
}

export interface PerEngineMutationBaseline {
  score: number;
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  totalMutants: number;
  packages?: Record<string, MutationPackageScore>;
  updatedAt: string;
}

// Single-report summary extends PerEngineMutationBaseline (never carries `engines?`):
export interface MutationReportSummary extends PerEngineMutationBaseline {
  compileError: number;
  ignored: number;
  packages: Record<string, MutationPackageScore>;
}

// Backward-compatible with CHG-086: top-level legacy fields are ALWAYS populated when
// `stryker-js` is present, and omitted when `stryker-js` is absent so non-Stryker engines
// never poison top-level `stryker-js` consumers.
export interface MutationBaseline {
  score?: number;
  killed?: number;
  survived?: number;
  timeout?: number;
  noCoverage?: number;
  totalMutants?: number;
  packages?: Record<string, MutationPackageScore>;
  updatedAt?: string;
  engines?: Partial<Record<MutationEngineId, PerEngineMutationBaseline>>;
}

export interface MutationDiagnostic {
  code: 'AISDLC007';
  severity: 'error' | 'warning';
  message: string;
  engine?: MutationEngineId;
  packageName?: string;
  currentScore?: number;
  baselineScore?: number;
  minScore?: number;
  delta?: number;
}

export interface MutationGateOptions {
  rootDir?: string;
  policyPath?: string;
  baselinePath?: string;
  reportPath?: string;
  configPath?: string;
  mutate?: string;
  engine?: string;
  incremental?: boolean;
  updateBaseline?: boolean;
  ratchet?: boolean;
  run?: boolean;
}

export interface MutationEngineResult {
  engine: MutationEngineId;
  success: boolean;
  state: 'GATE-PASSED' | 'GATE-BLOCKED';
  score: number;
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  compileError: number;
  ignored: number;
  totalMutants: number;
  packages: Record<string, MutationPackageScore>;
  baselineScore?: number;
  minMutationScore?: number;
  reportPath: string;
  diagnostics: MutationDiagnostic[];
}

// Extended MutationGateResult (100% backward-compatible with CHG-086):
// Adds optional `engine?: MutationEngineId` and `engines?: MutationEngineResult[]`.
```

In `packages/core/src/types/doctor.ts`, add `'mutation_tools'` to `DiagnosticCategory`:
```typescript
export type DiagnosticCategory =
  | 'git_hooks'
  | 'branch_safety'
  | 'schemas_pdac'
  | 'toolchain'
  | 'signing_readiness'
  | 'security_tools'
  | 'mutation_tools'
  | 'aisdlc_version';
```

### 2.2 Static 6-Engine Registry, Stack Markers, Execution Precedence & Native Report Paths (`mutation-runner.ts`)

`MUTATION_ENGINE_REGISTRY` is a prototype-safe `ReadonlyMap<MutationEngineId, MutationEngineSpec>` (never plain-object property lookup — prevents `CWE-1321` inherited property access):

| Engine ID | Stack | Detection Markers (shallow `maxDepth <= 3`, symlink-safe, confined to `realRoot`) | Static Executable, Static Args (`shell: false`) & Acceptable Exit Codes | Default Native Report Path(s) (checked under `<stackRoot>` first, fallback `<realRoot>`) | Install Remediation (shared by `AISDLC007` & `aisdlc doctor`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `stryker-js` | TypeScript / JavaScript | `package.json` AND Stryker config (`stryker.config.{mjs,js,cjs,json}` or `stryker.conf.{mjs,js,json}`) | `process.execPath` (`node`) + confined workspace `node_modules/@stryker-mutator/core/bin/stryker` `['run', resolvedConfig, ...]` (NOT global `PATH` `stryker`); exits: `[0]` | `policy.mutation_testing.report_path` or `reports/mutation/mutation.json` | `pnpm add -D @stryker-mutator/core @stryker-mutator/vitest-runner` |
| `stryker-net` | C# / .NET | `*.csproj`, `*.sln`, or `*.slnx` | `dotnet` `['stryker', '--reporter', 'json']` (probe verifies trusted `dotnet` + `dotnet-stryker` or `dotnet stryker --version`); exits: `[0]` | `StrykerOutput/reports/mutation-report.json`, else newest confined `StrykerOutput/<timestamp>/reports/mutation-report.json` | `dotnet tool install -g dotnet-stryker` |
| `pitest` | Java / Kotlin | `pom.xml` (Maven) or `build.gradle` / `build.gradle.kts` (Gradle) | Maven: `mvn` `['test-compile', 'org.pitest:pitest-maven:mutationCoverage', '-DoutputFormats=XML']`; Gradle: `gradle` `['pitest']`; exits: `[0]` | Maven: `target/pit-reports/mutations.xml` (or newest confined `target/pit-reports/<ts>/mutations.xml`); Gradle: `build/reports/pitest/mutations.xml` (or newest confined `build/reports/pitest/<ts>/mutations.xml`) | `Install Maven ('mvn') with org.pitest:pitest-maven or Gradle ('gradle') with info.solidsoft.pitest (on Windows, Maven/Gradle .cmd/.bat launchers are blocked; generate mutations.xml and run aisdlc verify mutation --engine pitest --report <path>)` |
| `mutmut` | Python | `pyproject.toml`, `setup.cfg`, `requirements.txt`, or `Pipfile` | `mutmut` `['run']`; exits: `[0..15]`. If no JSON report was written/updated, invokes same resolved `mutmut` with static args `['results']`, parses stdout via `parseMutmutReport`, and writes normalized JSON to confined `<stackRoot>/reports/mutation/mutmut.json` | `reports/mutation/mutmut.json`, `mutmut-results.json` | `pip install mutmut` |
| `cargo-mutants` | Rust | `Cargo.toml` | `cargo` `['mutants']` (never `--output mutants.out`, which double-nests `mutants.out/mutants.out/outcomes.json`); probe verifies `cargo-mutants` or `cargo mutants --version`; exits: `[0, 2, 3]` | `mutants.out/outcomes.json` | `cargo install cargo-mutants` |
| `gremlins` | Go | `go.mod` | Ensure confined `<stackRoot>/reports/mutation/` directory exists (`fs.mkdirSync(..., { recursive: true })`), then `gremlins` `['unleash', '--output', 'reports/mutation/gremlins.json']`; exits: `[0, 10]` | `reports/mutation/gremlins.json` | `go install github.com/go-gremlins/gremlins/cmd/gremlins@latest` |

**3-State Execution Precedence Matrix (`shouldRunMutationEngine(options, defaultReportExists)`)**:

| Priority | Condition | Result (`shouldRun`) | Rationale |
| :--- | :--- | :---: | :--- |
| **1** | `options.run === true` | `true` | ALWAYS spawn the selected engine(s) (handles CI `verify:mutation -- --run --ratchet`, `verify all --with-mutation`, and `SB-087-FAIL-2`). |
| **2** | `options.run === false` OR `Boolean(options.reportPath)` | `false` | NEVER spawn any engine; evaluate existing report(s) only (satisfies `SB-087-NOMINAL-ENGINE-REPORT-NORMALIZATION` and CHG-086 `--report`). |
| **3a** | `options.run === undefined` AND no `options.reportPath` AND (`Boolean(options.incremental)` OR `Boolean(options.mutate)`) | `true` | Spawn engine so incremental/scoped CI workflows (`.github/workflows/ci.yml` `--incremental --ratchet`) execute freshly. |
| **3b** | `options.run === undefined` AND no `options.reportPath` AND no `--incremental`/`--mutate` AND `defaultReportExists === true` | `false` | Evaluate the confined default native report directly WITHOUT spawning any runner (satisfies `SB-087-NOMINAL-*` and `SB-087-FAIL-1` with zero local tools installed). |
| **3c** | `options.run === undefined` AND no `options.reportPath` AND `defaultReportExists === false` | `true` | No confined default report exists -> attempt to execute engine (fails closed with missing-tool `AISDLC007` diagnostic if unavailable). |

**Runner Exit-Code & Report Freshness Guard (`runMutationEngine`)**:
- Signature: `runMutationEngine(engine: MutationEngineId, realRoot: string, options?: MutationGateOptions, stackRoot?: string): MutationRunResult`.
- Executes inside confined `effectiveCwd = stackRoot ? confineWorkspacePath(stackRoot, realRoot, { mustExist: true }) : realRoot`.
- Records `runStartedAtMs = Date.now()` immediately before spawning.
- Succeeds **ONLY** when `!proc.error`, `proc.status !== null`, `spec.acceptableExitCodes.includes(proc.status)`, AND the resulting confined report exists on disk with `fs.statSync(reportPath).mtimeMs >= runStartedAtMs - 1000` (guaranteeing a genuine crash returning a non-zero code such as `mutmut` exit `2` or `cargo-mutants` exit `2` can NEVER silently reuse a stale pre-existing report!).

**Engine Selection & Edge-Case Precedence**:
1. **`--engine <id>` specified**: Validate against `MUTATION_ENGINE_IDS` BEFORE any FS or subprocess call. Invalid value -> fail closed (`GATE-BLOCKED`, `AISDLC007`) listing all six supported IDs. Valid value -> evaluate ONLY `[{ engine: id, stackRoot }]` (resolving `stackRoot` from matching detected target if present, else `realRoot`; auto-detection of sibling engines bypassed).
2. **`--report <path>` specified WITH `--engine <id>`**: Confine `<path>`, normalize with `<id>`'s normalizer, and do NOT spawn any tool unless `options.run === true`.
3. **`--report <path>` specified WITHOUT `--engine`**: Default to `[{ engine: 'stryker-js', stackRoot: realRoot }]` for full CHG-086 backward compatibility (no tool spawned unless `options.run === true`). If `parseStrykerMutationReport` fails on the provided file, append an actionable hint to the `AISDLC007` diagnostic: `Hint: if this report belongs to another mutation engine, re-run with --engine <stryker-net|pitest|mutmut|cargo-mutants|gremlins>.`
4. **Neither `--engine` nor `--report` specified**: Run `detectMutationEngineTargets(realRoot)` returning targets in canonical `MUTATION_ENGINE_IDS` order (also exposed as `detectMutationEngines(realRoot): MutationEngineId[]`).
   - If `targets.length === 0`: fail closed (`GATE-BLOCKED`, `AISDLC007`) with diagnostic stating no supported mutation stack was detected and remediation suggesting `--engine <stryker-js|stryker-net|pitest|mutmut|cargo-mutants|gremlins>`.
   - If `targets.length >= 1`: evaluate ALL detected engine targets independently in canonical order.
5. **Stack Detection Confinement & Filtered Timestamped Report Discovery (`SEC-REQ-087-01`)**:
   - `detectMutationEngineTargets(rootDir)` scans up to `maxDepth = 3`, skips every directory in `POLYGLOT_EXCLUDED_DIR_SET` (`polyglot-registry.ts`: `node_modules`, `.git`, `bin`, `obj`, `dist`, `build`, `target`, `.venv`, `venv`, `__pycache__`, `.pytest_cache`, `reports`, `templates`, `examples`, `coverage`) **PLUS** `StrykerOutput`, `mutants.out`, `fixtures`, `scratch`, `out`, `.agent`, `.github`, ignores symbolic links (`entry.isSymbolicLink()`), and confines every discovered `stackRoot` via `confineWorkspacePath(dir, realRoot, { mustExist: true })` (if an engine matches multiple subdirectories, select deterministically by shallowest depth first, tie-broken by lexicographical POSIX relative path).
   - `resolveMutationEngineReportPath(engine, realRoot, stackRoot?, policy?)` checks `<effectiveStackRoot>/<defaultReport>` first and falls back to `<realRoot>/<defaultReport>` when `effectiveStackRoot !== realRoot`.
   - For timestamped report parent directories (`StrykerOutput`, `target/pit-reports`, `build/reports/pitest`): confine the parent directory via `confineWorkspacePath(parentDir, realRoot, { mustExist: true })` **BEFORE** calling `fs.readdirSync(confinedParent, { withFileTypes: true })`; filter entries to confined non-symlink subdirectories (`entry.isDirectory() && !entry.isSymbolicLink()`) that **actually contain** a confined non-symlink regular target report file (`reports/mutation-report.json` or `mutations.xml`) **BEFORE** reverse-sorting deterministically by directory name so empty or auxiliary folders never shadow a valid report.

### 2.3 Deterministic Report Normalizers & Exact Status Mapping (`mutation-normalizers.ts`)

All 6 normalizers produce the exact same `MutationReportSummary` shape and enforce the shared formula:
- **Pre-Read Size & Regular-File Guard (ALL 6 engines)**: Before calling `fs.readFileSync(reportPath, 'utf-8')`, `readConfinedMutationReport(reportPath, engine)` calls `fs.statSync(reportPath)` and fails closed (`GATE-BLOCKED`, `AISDLC007`) if `!stat.isFile() || stat.size > MAX_MUTATION_REPORT_BYTES` (`50 * 1024 * 1024` bytes = 50 MB). `normalizeMutationReport` additionally checks `Buffer.byteLength(rawContent, 'utf-8') <= MAX_MUTATION_REPORT_BYTES` for direct in-memory string callers.
- **Prototype-Safe Lookups (`CWE-1321`)**: Every engine status map (`STRYKER_STATUS_MAP`, `PITEST_STATUS_MAP`, `MUTMUT_STATUS_MAP`, `CARGO_MUTANTS_STATUS_MAP`, `GREMLINS_STATUS_MAP`) is implemented as a `ReadonlyMap<string, keyof MutantTally | 'non_scored'>` (zero plain-object indexing, immune to `toString`/`constructor`/`__proto__`).
- `scoredMutants = killed + timeout + survived + noCoverage`
- If `scoredMutants === 0` -> **FAIL CLOSED** (`AISDLC007: <engine> report contains 0 scored mutants`).
- `score = ((killed + timeout) / scoredMutants) * 100`
- `totalMutants = scoredMutants`
- Every counter (`killed`, `survived`, `timeout`, `noCoverage`, `compileError`, `ignored`, `totalMutants`) MUST satisfy `Number.isSafeInteger(v) && v >= 0`, and `isValidMutationScore(score)` MUST hold (`typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100`).

| Engine | Accepted Native Schema | Status -> `MutantTally` Mapping (via `ReadonlyMap`) | Fail-Closed Rejection Conditions |
| :--- | :--- | :--- | :--- |
| `stryker-js` & `stryker-net` | Mutation Testing Elements JSON: `{ files: { "<path>": { mutants: [{ status }] } } }` | `Killed -> killed`, `Survived -> survived`, `Timeout -> timeout`, `NoCoverage -> noCoverage`, `CompileError -> compileError`, `Ignored -> ignored`, `RuntimeError \| Pending -> non-scored (valid)` | `__proto__`/`constructor`/`prototype` keys, >50 MB / non-file, missing/non-object `files`, non-array `mutants`, unknown `status`, `0` scored mutants |
| `pitest` | PITest XML: `<mutations><mutation detected="true\|false" status="...">...</mutation></mutations>` | `KILLED -> killed`, `SURVIVED -> survived`, `NO_COVERAGE -> noCoverage`, `TIMED_OUT -> timeout`, `NON_VIABLE -> compileError`, `MEMORY_ERROR \| RUN_ERROR \| NOT_STARTED \| STARTED -> ignored` | Unclosed `<!--` or stray `-->`, ANY remaining `<!` substring (`<!DOCTYPE`, `<!ENTITY`, `<!ELEMENT`, `<!ATTLIST`, `<!NOTATION`, `<![CDATA[`), any `&...;` outside the 5 XML built-ins or `%...;` parameter entities, >50 MB / non-file, missing/malformed `<mutations>...</mutations>` or trailing content outside root, truncated/unclosed `<mutation` tags or quotes, missing/unknown `status`, `0` scored mutants |
| `mutmut` | Deterministic JSON (3 forms): (a) flat summary `{ killed, survived, timeout?, suspicious?, skipped?, no_tests?, not_checked?, compile_error? }`; (b) `{ mutants: [{ status }] }`; (c) `{ results: { "<id>": "<status>" } }` **OR** deterministic `mutmut results` CLI text (v2/v3 section headers `Survived (N)` / `Killed (N)` / `Timed out (N)` / `Suspicious (N)` / `Skipped (N)` / `Not checked (N)` / `No tests (N)`, key-value summary lines, or v3 `<mutant_id>: <status>` lines) | `killed -> killed`, `survived \| suspicious -> survived`, `timeout \| timed_out -> timeout`, `no_tests \| nocoverage \| no_coverage -> noCoverage`, `compile_error \| typecheck_failed \| segfault -> compileError`, `skipped \| not_checked -> ignored` (normalized via `.trim().toLowerCase().replace(/[\s-]+/g, '_')`) | Prototype keys, >50 MB / non-file, unrecognized JSON or unparseable CLI text lines, negative / fractional / non-finite counts, unknown status string, `0` scored mutants |
| `cargo-mutants` | `mutants.out/outcomes.json`: `{ outcomes: [{ scenario: "Baseline" \| { Mutant: { package?, file? } }, summary: "..." }] }` | `CaughtMutant -> killed`, `MissedMutant -> survived`, `Timeout -> timeout`, `Unviable -> compileError`, `Skipped -> ignored`. `summary === "Success"` is permitted **STRICTLY** when `scenario === "Baseline"` (skipped from mutant tally; failed `Baseline` OR `{ scenario: { Mutant: ... }, summary: "Success" }` fails closed!) | Prototype keys, >50 MB / non-file, missing/non-array `outcomes`, failed `Baseline` scenario, `summary: "Success"` on a `Mutant` scenario, unknown `summary`, `0` scored mutants |
| `gremlins` | Gremlins JSON: `{ files: [{ file_name?, mutations: [{ status }] }] }` **OR** top-level summary fields (`mutants_killed`, `mutants_lived`, `mutants_timed_out?`, `mutants_not_covered?`, `mutants_not_viable?`, `mutants_skipped?`, and concise aliases `killed`, `lived`, `timed_out?`, `not_covered?`, `not_viable?`, `skipped?`) | Status normalized via `.trim().toUpperCase().replace(/[\s-]+/g, '_')` (handles `"TIMED OUT"`, `"NOT COVERED"`, `"NOT VIABLE"` as well as underscored forms): `KILLED -> killed`, `LIVED -> survived`, `TIMED_OUT -> timeout`, `NOT_COVERED -> noCoverage`, `NOT_VIABLE -> compileError`, `SKIPPED \| RUNNABLE -> ignored` | Prototype keys, >50 MB / non-file, missing `files` array and no recognized top-level summary fields, non-array `mutations`, negative/non-integer summary counts, unknown `status`, `0` scored mutants |

**Hardened Linear Zero-Dependency PITest XML Parser (`parsePitestXmlReport` — O(n), Zero ReDoS, Zero Comment/CDATA Spoofing)**:
1. Enforce `Buffer.byteLength(rawXml, 'utf-8') <= MAX_MUTATION_REPORT_BYTES`; strip optional UTF-8 BOM (`\uFEFF`).
2. **Strip XML Comments Linearly**: Walk `indexOf('<!--')` / `indexOf('-->')` in O(n) (zero regex). Fail closed immediately on any unclosed `<!--` or stray `-->` outside comments.
3. **Reject ALL `<!` Constructs in O(n)**: If the comment-stripped XML contains `<!` anywhere (`cleaned.includes('<!')`), fail closed immediately — deterministically blocks `<!DOCTYPE`, `<!ENTITY`, `<!ELEMENT`, `<!ATTLIST`, `<!NOTATION`, and `<![CDATA[` with zero regex backtracking and zero spoofing surface.
4. **Reject Custom & Parameter Entities (Never Expand)**: Scan `&` linearly to `;` and fail closed on any unclosed `&` or any reference name outside the 5 XML built-ins (`amp`, `lt`, `gt`, `quot`, `apos`); likewise reject any `%...;` parameter entity token.
5. **Prolog & Root Validation**: Strip optional single leading XML prolog `<?xml ...?>` via linear `indexOf` (failing on unclosed `<?`), trim outer whitespace, and validate root opens with `<mutations...>` and terminates cleanly with `</mutations>` with **no trailing non-whitespace content outside the root element** (rejecting empty `<mutations/>` and multi-root / trailing garbage).
6. **Linear Quote-Aware `<mutation ...>` Tag & Attribute Scanner**: Scan the `<mutations>` body character-by-character tracking active quote delimiter (`"` or `'`) inside tag headers so `>` inside quoted attribute values (e.g., `description="x > 0"`) never terminates a tag prematurely; reject unclosed quotes, truncated `<mutation` tags, unmatched `</mutation>` tags, and missing/unknown `status`; look up `status` in `ReadonlyMap` `PITEST_STATUS_MAP`, optionally group by `<mutatedClass>` / `<sourceFile>` into deterministic `packages`, and finalize via shared `finalizeMutationSummary`.

### 2.4 Per-Engine Baseline Persistence, Conflict Detection & CHG-086 Backward Compatibility (`mutation-gate.ts`)

`quality-baseline.json` structure (when `stryker-js` is present; when `stryker-js` is absent, top-level `score`/counts/`packages` are omitted and only `engines` + `updatedAt` are stored under `mutation`):
```json
{
  "version": "1.0",
  "generatedAt": "2026-12-08T00:00:00.000Z",
  "totalViolations": 2,
  "violations": [ "..." ],
  "mutation": {
    "score": 82.5,
    "killed": 33,
    "survived": 7,
    "timeout": 0,
    "noCoverage": 0,
    "totalMutants": 40,
    "updatedAt": "2026-12-10T10:30:00.000Z",
    "engines": {
      "stryker-js": { "score": 82.5, "killed": 33, "survived": 7, "timeout": 0, "noCoverage": 0, "totalMutants": 40, "updatedAt": "2026-12-10T10:30:00.000Z" },
      "mutmut": { "score": 78.0, "killed": 39, "survived": 11, "timeout": 0, "noCoverage": 0, "totalMutants": 50, "updatedAt": "2026-12-10T10:30:00.000Z" }
    }
  }
}
```
Rules:
1. **Strict Validation on Read (`validatePerEngineBaselines`)**: Whenever `quality-baseline.json` is parsed via `parseSafeJsonObject` (which throws on `__proto__`, `constructor`, `prototype`), if `mutation` is present:
   - Must be a plain JSON object (`isPlainJsonObject(mutation)`).
   - Require valid finite `[0, 100]` top-level `mutation.score` whenever `mutation.engines === undefined` (legacy CHG-086) **OR** whenever `mutation.score !== undefined` (and if top-level counts / `packages` are present, validate non-negative safe integers and finite `[0, 100]` package scores).
   - Whenever `mutation.engines !== undefined`: require a **non-empty** plain object (`isPlainJsonObject(mutation.engines) && Object.keys(mutation.engines).length > 0`) whose keys are ALL strictly in `MUTATION_ENGINE_IDS` (rejects `__proto__`, `constructor`, `prototype`, and any unknown engine ID), where every entry is a plain object with valid finite `[0, 100]` `score`, finite non-negative safe integer counts (`killed`, `survived`, `timeout`, `noCoverage`, `totalMutants`), and valid `packages` sub-entries (if present: plain object with every value having finite `[0, 100]` `score` and finite non-negative safe integer `totalMutants`).
2. **Per-Engine Baseline Resolution & Conflict Detection (`resolveEngineBaselineScore`)**:
   - Invokes `validatePerEngineBaselines(mutation)` when `mutation !== undefined`.
   - **For `engine === 'stryker-js'`**: If **BOTH** `mutation.engines?.['stryker-js']` **AND** top-level `mutation.score !== undefined` exist and differ (`Math.abs(engScore - topScore) > 1e-9`), **FAIL CLOSED** (`GATE-BLOCKED`, `AISDLC007: Conflicting legacy top-level mutation.score vs mutation.engines['stryker-js'].score`). Otherwise return `mutation.engines?.['stryker-js']?.score ?? mutation.score` (prevents ratchet bypass when `mutation.engines` contains sibling engines without `stryker-js` while top-level legacy `mutation.score` is present!).
   - **For non-`stryker-js` engines**: Return **ONLY** `mutation.engines?.[engine]?.score` (strictly isolated — never reads top-level `mutation.score` or another engine's score).
3. **Pure Multi-Engine Evaluation + Single Atomic Post-Loop Write (`writePerEngineMutationBaseline`)**:
   - Separate pure evaluation from baseline persistence completely: evaluate **ALL** selected engine targets first; **ONLY** if ALL evaluated engines pass `min_mutation_score` AND per-engine ratchet AND `options.updateBaseline === true`, execute **ONE** single atomic `writePerEngineMutationBaseline` call after the loop completes (zero partial writes!).
   - Preserves `version`, `generatedAt`, `totalViolations`, `violations[]`, and all untouched sibling `mutation.engines.*` entries.
   - When updating a legacy CHG-086 baseline (no `engines` yet) with a non-`stryker-js` engine, first migrates/preserves the legacy top-level `stryker-js` block into `mutation.engines['stryker-js']` alongside the new engine entry so the legacy `stryker-js` floor is never lost.
   - Populates and synchronizes top-level `mutation.score`/counts/`packages`/`updatedAt` **ONLY** from `engines['stryker-js']` whenever `stryker-js` exists in `engines`; omits top-level `score`/counts/`packages` when `stryker-js` is absent so a non-`stryker-js` engine NEVER poisons `stryker-js`!
   - Persists via `atomicRenameJsonFile` (same-directory unique temp file + direct `fs.renameSync`, no `rmSync` prior to rename, no `writeFileSync` fallback).
4. **Multi-Engine Result Aggregation**:
   - Single engine evaluated -> top-level `MutationGateResult` fields (`score`, counts, `packages`, `baselineScore`, `reportPath`) equal that engine's values verbatim (100% CHG-086 parity), plus `engine` and `engines: [engineResult]`.
   - Multiple engines evaluated -> `success = engines.every(e => e.success)`, `state = success ? 'GATE-PASSED' : 'GATE-BLOCKED'`, `diagnostics = engines.flatMap(e => e.diagnostics)`, `engines: [...]`. Top-level `score` is the conservative minimum across evaluated engines (`Math.min(...)`, never an average) and ratcheting is strictly per-engine.

### 2.5 `aisdlc doctor` Integration (`packages/core/src/doctor/mutation-tools-check.ts`)
- Add `MutationToolsHealthCheck` registered in `DoctorOrchestrator.runAll` (`packages/core/src/doctor/doctor-service.ts`) under category `'mutation_tools'` (`title: 'Polyglot Mutation Testing Tools'`).
- Detects stacks via `detectMutationEngineTargets(rootDir)` — **100% identical detection parity** with `aisdlc verify mutation` (including `stryker-js` requiring both `package.json` and Stryker config).
- For each detected target `{ engine, stackRoot }`, calls `probeMutationEngineAvailability(engine, rootDir, { timeout: options.timeout ?? 2000, stackRoot })` with strictly `shell: false`, `windowsHide: true`, bounded `timeout` (default `2000ms` / `DoctorOptions.timeout`), bounded `maxBuffer: 64 * 1024`, `env: buildSafeMutationEnvironment(realRoot)`, and trusted `PATH` (or confined workspace `node_modules/@stryker-mutator/core/bin/stryker` via `process.execPath` for `stryker-js`).
- When a detected engine's tool is unavailable: emits `DiagnosticFinding`:
  - `id: WARN_MUTATION_TOOL_<ENGINE_ID_UPPER_SNAKE>_MISSING` (e.g., `WARN_MUTATION_TOOL_CARGO_MUTANTS_MISSING`)
  - `category: 'mutation_tools'`
  - `status: 'warn'` (non-blocking — never `'fail'`)
  - `message: Mutation engine "${engine}" (stack: ${stack}) tool is not available on trusted PATH.`
  - `remediation`: exact `MUTATION_ENGINE_REGISTRY.get(engine)!.installRemediation` string shared with `AISDLC007` (`FR-087-02`, `SB-087-FAIL-2`).
- All finding messages/details pass through `redactSensitiveDiagnostics` + `sanitizeDlpText`.

### 2.6 CLI Subcommand & `verify all` Integration (`packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`)
- Add `.option('-e, --engine <engine>', 'Mutation engine override: stryker-js|stryker-net|pitest|mutmut|cargo-mutants|gremlins')` to `aisdlc verify mutation`.
- Update `emitMutationGateJson` to preserve all CHG-086 top-level fields and include `engines: result.engines` (each item containing `engine`, `state`, `success`, `score`, `baselineScore`, `minMutationScore`, `reportPath`, counts, `diagnostics`).
- Update `printMutationGateText` to print a per-engine summary line (`[PASS|BLOCKED] <engine>: <score>% (baseline: <baseline>%, report: <relPath>)`) alongside diagnostics.
- Update `evaluateConditionalMutationGate` for `aisdlc verify all`:
  1. Always validate `options.policy` and `policy.mutation_testing.report_path` via `resolveMutationReportCandidate(root, options.policy)` first (fail-closed `GATE-BLOCKED` on traversal/symlink escape, preserving CHG-086 confinement tests).
  2. **When `options.withMutation === true`**: invoke `verifyMutationGate({ rootDir: root, policyPath: options.policy, baselinePath: typeof options.baseline === 'string' ? options.baseline : undefined, ratchet: options.ratchet, run: true })` so every detected engine runs freshly (stale partial reports are never silently reused, and missing tools or 0 stacks fail closed).
  3. **When `options.withMutation` is falsy (default local `verify all`)**: inspect detected stack targets (`detectMutationEngineTargets(root)`) plus the legacy `stryker-js` report candidate (`resolveMutationReportCandidate(root, options.policy)`), collecting ONLY targets whose confined default native report **already exists on disk**.
     - If **ZERO** default native reports exist -> return `{ success: true, state: 'SKIPPED' }` (never spawns any runner, keeps default local `verify all` fast).
     - If **1..N** default native reports exist -> evaluate **ONLY** those existing report targets via `verifyMutationGate({ ..., engine, reportPath, run: false })` (never spawns any tool and never fails closed on a sibling detected stack that does not yet have a report on disk!).

---

## 3. Error Handling and Security Mitigation Protocols (`SEC-REQ-087-01`, `SEC-REQ-087-02`)
1. **Closed 6-Engine Allowlist & Static Argument Dispatch (`SEC-REQ-087-01`, `CWE-78`)**:
   - `assertValidMutationEngineId(engine)` accepts ONLY exact members of `MUTATION_ENGINE_IDS` via `ReadonlySet`/`ReadonlyMap`. No user-supplied strings are interpolated into polyglot runner commands or flags (`--mutate`/`--config` remain confined to `stryker-js` with existing `SEC-REQ-086-01` validation).
2. **Hardened Trusted System `PATH` Resolution, Sanitized Env & Windows `.exe`-Only Guard (`SEC-REQ-087-01`, `CWE-426`, `CVE-2024-27980`)**:
   - `resolveSafeMutationBinary(binaryName, realRoot)` reads `PATH` case-insensitively on `win32` (`PATH`/`Path`), rejects empty entries, `.`, relative entries, canonicalizes **BOTH** the `PATH` directory AND the resolved candidate binary file via `fs.realpathSync`, and rejects if **EITHER** satisfies `isWithinRealRoot(canonical, realRoot)` (defeating workspace subdirectories `<realRoot>/bin`, `<realRoot>/scripts`, `<realRoot>/node_modules/.bin`, and symlink escapes pointing back inside `realRoot`).
   - Verifies `fs.statSync(canonicalBinary).isFile()` (and `fs.accessSync(canonicalBinary, fs.constants.X_OK)` on POSIX).
   - **Windows Execution Policy**: On `win32`, resolves native `.exe` **ONLY** (post-`realpathSync` check `/\.exe$/i`) and explicitly rejects `.cmd`, `.bat`, `.ps1`, `.com` case-insensitively (guaranteeing `cmd.exe` is never invoked). For `pitest` on Windows where Maven/Gradle ship `.cmd`/`.bat` launchers, remediation directs users to generate `mutations.xml` externally and run `aisdlc verify mutation --engine pitest --report <path>`.
   - **`stryker-js` Isolation**: Both `probeMutationEngineAvailability` and `runMutationEngine` resolve and execute the confined workspace entrypoint `node_modules/@stryker-mutator/core/bin/stryker` via `process.execPath`, never a global `stryker` on `PATH`.
   - **Dedicated `buildSafeMutationEnvironment(realRoot)`**: Implemented directly in `mutation-runner.ts` (NOT reusing `process-runner.ts`'s exact-root-only `sanitizePathValue`); strips EVERY `PATH`/`Path` entry whose `realpathSync` satisfies `isWithinRealRoot(dir, realRoot)`, strips dangerous loader variables (`NODE_OPTIONS`, `NODE_PATH`, `LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`, `GIT_EXEC_PATH`, `PYTHONSTARTUP`, `PYTHONPATH`), and omits `ComSpec`/`COMSPEC`.
   - Every subprocess call (`runMutationEngine`, `probeMutationEngineAvailability`) strictly sets `shell: false`, `windowsHide: true`, `env: buildSafeMutationEnvironment(realRoot)`, and confined `cwd: effectiveStackRoot`; `probeMutationEngineAvailability` additionally enforces bounded `timeout` (default `2000ms` / `DoctorOptions.timeout`) and `maxBuffer: 64 * 1024`.
3. **Workspace Path Confinement (`SEC-REQ-087-01`, `CWE-22`, `CWE-59`)**:
   - Every auto-detected `stackRoot`, timestamped native report parent directory and filtered report subdirectory, default report path, `--report`, `--baseline`, and `--policy` is confined via `confineWorkspacePath` (`isWithinRealRoot` + `lstatSync` symlink rejection + `realpathSync` + case-insensitive `/^\.git$/i` segment rejection).
4. **Pre-Read 50 MB Guard, Linear Hardened PITest XML, Prototype-Safe Lookups & Finite Ratchet Bounds (`SEC-REQ-087-02`, `CWE-611`, `CWE-776`, `CWE-1321`, `CWE-20`)**:
   - `readConfinedMutationReport` checks `fs.statSync(reportPath)` (`isFile()` + `size <= 50 MB`) BEFORE calling `fs.readFileSync` for ALL 6 engines.
   - Linear O(n) `parsePitestXmlReport` strips `<!--...-->` via `indexOf` (rejecting unclosed comments), rejects ANY remaining `<!` substring (blocking `<!DOCTYPE`, `<!ENTITY`, `<!ELEMENT`, `<!ATTLIST`, `<!NOTATION`, `<![CDATA[` with zero regex backtracking), rejects custom `&...;` / `%...;` entities, validates strict `<mutations>...</mutations>` boundaries with no trailing content, and scans `<mutation ...>` tags with a quote-aware character scanner.
   - All JSON parsers reject `__proto__`, `constructor`, and `prototype` at any depth; all status maps and `MUTATION_ENGINE_REGISTRY` use `ReadonlyMap` (zero prototype lookup); `validatePerEngineBaselines` enforces non-empty allowlisted `mutation.engines` keys, finite `[0, 100]` scores (including `packages`), non-negative safe integers, and conflict detection between top-level and `engines['stryker-js']`.
5. **AST Complexity Decomposition**:
   - Keep `mutation-normalizers.ts`, `mutation-runner.ts`, `mutation-gate.ts`, `mutation-tools-check.ts`, and `verify.ts` decomposed into small cohesive functions (`<= 40` lines, CC `<= 10`, Cognitive `<= 15`, Maintainability `>= 50`).

---

## 4. License Policy Compliance (`license-policy.yaml`)
`CHG-087` adds **zero** new npm dependencies to `package.json`, `packages/core/package.json`, or `packages/cli/package.json`. All XML/JSON parsing, stack detection, and binary probing use built-in Node.js modules (`node:fs`, `node:path`, `node:child_process`, `node:crypto`), guaranteeing 100% `license-policy.yaml` compliance with zero transitive license exposure.

---

## 5. Revision History

| Version | Date | Author | Change Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-10 | agent-system-architect | Complete technical design, 6-engine contracts, XXE-free XML spec, per-engine baseline ratchet, Windows trusted-PATH policy, and doctor integration for CHG-087 | CHG-087 |
| **1.1.0** | 2026-12-10 | agent-system-architect | Checkpoint 1 Round 1 remediation: 3-state execution matrix & `verify all` partial-report logic, `MutationReportSummary extends PerEngineMutationBaseline` & baseline conflict/atomic post-loop writes, hardened `resolveSafeMutationBinary` + `buildSafeMutationEnvironment`, confined `stackRoot` propagation & real-world runner/report hardening, pre-read 50 MB guard, linear quote-aware PITest XML parser, filtered timestamped dirs, and `ReadonlyMap` lookups | CHG-087 |
