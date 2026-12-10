---
id: DSG-CHG-087
type: spec-design
change-id: CHG-087
title: "Technical Design: Polyglot Mutation Testing Engines for Gate AISDLC007"
version: "1.0.0"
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
      - "resolveMutationEngineReportPath"
      - "resolveSafeMutationBinary"
      - "probeMutationEngineAvailability"
      - "runMutationEngine"
  - component: "CMP-CORE"
    interface: "PerEngineMutationRatchetContract"
    methods:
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
| **Domain Core Types (`CMP-CORE`)** | `packages/core/src/types/index.ts`, `packages/core/src/types/doctor.ts` | Define closed `MUTATION_ENGINE_IDS` union (`MutationEngineId`), `PerEngineMutationBaseline`, `MutationEngineResult`, optional `MutationBaseline.engines`, optional `MutationGateOptions.engine`, optional `MutationDiagnostic.engine`, optional `MutationGateResult.engines`, and `'mutation_tools'` `DiagnosticCategory`. |
| **Polyglot Normalizers (`CMP-CORE`)** | `packages/core/src/verifiers/mutation-normalizers.ts` | Pure, zero-dependency, deterministic report normalizers for all 6 engines (`stryker-js`, `stryker-net`, `pitest`, `mutmut`, `cargo-mutants`, `gremlins`), bounded 50 MB size check, XXE-free PITest XML parser, prototype-safe JSON parsing, strict finite non-negative integer count validation, and unified `score = (killed + timeout) / scoredMutants * 100` computation. |
| **Polyglot Runner & Stack Detector (`CMP-CORE`)** | `packages/core/src/verifiers/mutation-runner.ts` | Static deep-frozen `MUTATION_ENGINE_REGISTRY` table (`id -> markers, executable, static args, default report path(s), install remediation`), shallow workspace-confined symlink-safe `detectMutationEngines`, confined native report discovery (including timestamped `StrykerOutput` / PITest report dirs), trusted system `PATH` binary resolution (`resolveSafeMutationBinary`, Windows `.exe`-only, zero `.cmd`/`.bat`/workspace shims), `probeMutationEngineAvailability`, and shell-free `runMutationEngine`. |
| **Per-Engine Ratchet & Gate Orchestrator (`CMP-CORE`)** | `packages/core/src/verifiers/mutation-gate.ts`, `packages/core/src/index.ts` | Preserve all CHG-086 exports intact; extend `verifyMutationGate` to resolve engines (`--engine` override, `--report` default `stryker-js`, or auto-detected stack list), fail closed when 0 stacks detected under `--run`, evaluate each engine independently against `mutation.engines.<engine>` (with CHG-086 legacy top-level fallback for `stryker-js`), block if ANY engine fails, and atomically persist `mutation.engines.<engine>` on `--update-baseline` preserving AST `violations[]` and sibling engine entries. |
| **Doctor Availability Check (`CMP-CORE`)** | `packages/core/src/doctor/mutation-tools-check.ts`, `packages/core/src/doctor/doctor-service.ts`, `packages/core/src/doctor/index.ts` | Add `MutationToolsHealthCheck` (`category: 'mutation_tools'`) probing detected stack mutation engine availability via `probeMutationEngineAvailability` (`shell: false`, trusted `PATH`) and reporting missing tools at non-blocking `'warn'` severity with the exact same remediation string as `AISDLC007`. |
| **Driving CLI Adapter (`CMP-CLI`)** | `packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts` | Add `--engine <stryker-js\|stryker-net\|pitest\|mutmut\|cargo-mutants\|gremlins>` to `aisdlc verify mutation`, render per-engine scores/baselines/verdicts in both text and `--json` outputs (preserving all CHG-086 top-level fields), and update `evaluateConditionalMutationGate` in `aisdlc verify all` to trigger `AISDLC007` whenever ANY default report for a detected stack (or Stryker report) exists or `--with-mutation` is passed. |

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
        MG->>MR: resolveTargetEngines (explicit --engine | --report -> stryker-js | detectMutationEngines)
        alt No stacks detected & no --engine
            MR-->>MG: fail closed AISDLC007 suggesting --engine <id> (GATE-BLOCKED)
        else 1..N engines selected
            loop Each engine in canonical MUTATION_ENGINE_IDS order
                opt --run (or no --report supplied)
                    MG->>MR: runMutationEngine(engine, realRoot) [trusted PATH, shell:false, no .cmd/.bat/shims]
                end
                MG->>MR: resolveMutationEngineReportPath(engine, realRoot) [isSafeWithinRoot + realpathSync]
                MG->>MN: normalizeMutationReport(engine, rawContent) [50MB cap, XXE-free XML, proto-safe JSON]
                MG->>BASE: resolveEngineBaselineScore(existing, engine) [engines.<id> or legacy stryker-js fallback]
                MG->>MG: evaluateMutationThresholds(summary, ratchetActive, engineBaseline, minScore)
            end
            alt Any engine blocked
                MG-->>CLI: success=false, state=GATE-BLOCKED, engines[] (baseline untouched)
            else All engines passed
                opt --update-baseline
                    MG->>BASE: writePerEngineMutationBaseline (same-dir temp + fs.renameSync, preserves violations & sibling engines)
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

export interface MutationBaseline {
  score: number;
  killed: number;
  survived: number;
  timeout: number;
  noCoverage: number;
  totalMutants: number;
  packages?: Record<string, MutationPackageScore>;
  engines?: Partial<Record<MutationEngineId, PerEngineMutationBaseline>>;
  updatedAt: string;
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

### 2.2 Static 6-Engine Registry, Stack Markers & Native Report Paths (`mutation-runner.ts`)

`MUTATION_ENGINE_REGISTRY` is a deep-frozen static table indexed strictly by `MutationEngineId`:

| Engine ID | Stack | Detection Markers (shallow `maxDepth <= 3`, symlink-safe, confined to `realRoot`) | Static Executable & Static Args (`shell: false`) | Default Native Report Path(s) (confined) | Install Remediation (shared by `AISDLC007` & `aisdlc doctor`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `stryker-js` | TypeScript / JavaScript | `package.json` AND Stryker config (`stryker.config.{mjs,js,cjs,json}` or `stryker.conf.{mjs,js,json}`) | `process.execPath` (`node`) + confined `node_modules/@stryker-mutator/core/bin/stryker` `['run', resolvedConfig, ...]` | `policy.mutation_testing.report_path` or `reports/mutation/mutation.json` | `pnpm add -D @stryker-mutator/core @stryker-mutator/vitest-runner` |
| `stryker-net` | C# / .NET | `*.csproj`, `*.sln`, or `*.slnx` | `dotnet` `['stryker', '--reporter', 'json']` (probe verifies `dotnet` + `dotnet-stryker` or `dotnet stryker --version`) | `StrykerOutput/reports/mutation-report.json`, else newest confined `StrykerOutput/<timestamp>/reports/mutation-report.json` | `dotnet tool install -g dotnet-stryker` |
| `pitest` | Java / Kotlin | `pom.xml` (Maven) or `build.gradle` / `build.gradle.kts` (Gradle) | Maven: `mvn` `['test-compile', 'org.pitest:pitest-maven:mutationCoverage', '-DoutputFormats=XML']`; Gradle: `gradle` `['pitest']` | Maven: `target/pit-reports/mutations.xml` (or newest confined `target/pit-reports/<ts>/mutations.xml`); Gradle: `build/reports/pitest/mutations.xml` (or newest confined `build/reports/pitest/<ts>/mutations.xml`) | `Install Maven ('mvn') with org.pitest:pitest-maven or Gradle ('gradle') with info.solidsoft.pitest` |
| `mutmut` | Python | `pyproject.toml`, `setup.cfg`, `requirements.txt`, or `Pipfile` | `mutmut` `['run']` (plus `mutmut results` structured count fallback when no JSON file exists after run) | `reports/mutation/mutmut.json`, `mutmut-results.json` | `pip install mutmut` |
| `cargo-mutants` | Rust | `Cargo.toml` | `cargo` `['mutants', '--output', 'mutants.out']` (probe verifies `cargo-mutants` or `cargo mutants --version`) | `mutants.out/outcomes.json` | `cargo install cargo-mutants` |
| `gremlins` | Go | `go.mod` | `gremlins` `['unleash', '--output', 'reports/mutation/gremlins.json']` | `reports/mutation/gremlins.json` | `go install github.com/go-gremlins/gremlins/cmd/gremlins@latest` |

**Engine Selection & Edge-Case Precedence**:
1. **`--engine <id>` specified**: Validate against `MUTATION_ENGINE_IDS` BEFORE any FS or subprocess call. Invalid value -> fail closed (`GATE-BLOCKED`, `AISDLC007`) listing all six supported IDs. Valid value -> evaluate ONLY `[id]` (auto-detection bypassed).
2. **`--report <path>` specified WITH `--engine <id>`**: Confine `<path>`, normalize with `<id>`'s normalizer, and do NOT spawn any tool unless `--run` is explicitly `true`.
3. **`--report <path>` specified WITHOUT `--engine`**: Default to `['stryker-js']` for full CHG-086 backward compatibility (no tool spawned unless `--run` is `true`).
4. **Neither `--engine` nor `--report` specified**: Run `detectMutationEngines(realRoot)` returning engines in canonical `MUTATION_ENGINE_IDS` order.
   - If `detected.length === 0`: fail closed (`GATE-BLOCKED`, `AISDLC007`) with diagnostic stating no supported mutation stack was detected and remediation suggesting `--engine <stryker-js|stryker-net|pitest|mutmut|cargo-mutants|gremlins>` (applies to `--run` and bare `aisdlc verify mutation`).
   - If `detected.length >= 1`: evaluate ALL detected engines independently in canonical order.
5. **Stack Detection Confinement (`SEC-REQ-087-01`)**: `detectMutationEngines(rootDir)` scans up to `maxDepth = 3`, skips excluded directories (`node_modules`, `.git`, `dist`, `build`, `target`, `coverage`, `reports`, `.venv`, `venv`, `StrykerOutput`, `mutants.out`), ignores symbolic links (`entry.isSymbolicLink()`), and verifies every scanned directory stays confined within `realRoot` (`isWithinRealRoot` + `realpathSync`). Timestamped report subdirectories (`StrykerOutput/<ts>/reports/mutation-report.json`, `target/pit-reports/<ts>/mutations.xml`, `build/reports/pitest/<ts>/mutations.xml`) likewise reject symlinks and are sorted deterministically via reverse `canonicalSort` before confinement via `confineWorkspacePath`.

### 2.3 Deterministic Report Normalizers & Exact Status Mapping (`mutation-normalizers.ts`)

All 6 normalizers produce the exact same `MutationReportSummary` shape and enforce the shared formula:
- `scoredMutants = killed + timeout + survived + noCoverage`
- If `scoredMutants === 0` -> **FAIL CLOSED** (`AISDLC007: <engine> report contains 0 scored mutants`).
- `score = ((killed + timeout) / scoredMutants) * 100`
- `totalMutants = scoredMutants`
- Every counter (`killed`, `survived`, `timeout`, `noCoverage`, `compileError`, `ignored`, `totalMutants`) MUST satisfy `Number.isSafeInteger(v) && v >= 0`, and `isValidMutationScore(score)` MUST hold (`typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100`).
- **Input Size Bound**: `MAX_MUTATION_REPORT_BYTES = 50 * 1024 * 1024` (50 MB) enforced prior to parsing.

| Engine | Accepted Native Schema | Status -> `MutantTally` Mapping | Fail-Closed Rejection Conditions |
| :--- | :--- | :--- | :--- |
| `stryker-js` & `stryker-net` | Mutation Testing Elements JSON: `{ files: { "<path>": { mutants: [{ status }] } } }` | `Killed -> killed`, `Survived -> survived`, `Timeout -> timeout`, `NoCoverage -> noCoverage`, `CompileError -> compileError`, `Ignored -> ignored`, `RuntimeError \| Pending -> non-scored (valid)` | `__proto__`/`constructor`/`prototype` keys, missing/non-object `files`, non-array `mutants`, unknown `status`, `0` scored mutants |
| `pitest` | PITest XML: `<mutations><mutation detected="true\|false" status="...">...</mutation></mutations>` | `KILLED -> killed`, `SURVIVED -> survived`, `NO_COVERAGE -> noCoverage`, `TIMED_OUT -> timeout`, `NON_VIABLE -> compileError`, `MEMORY_ERROR \| RUN_ERROR \| NOT_STARTED \| STARTED -> ignored` | Any `<!DOCTYPE`, `<!ENTITY`, `<!ELEMENT`, `<!ATTLIST`, `SYSTEM`, `PUBLIC`, custom `&entity;` refs, >50 MB input, missing `<mutations>` / `</mutations>`, truncated/unclosed `<mutation` tags, missing/unknown `status`, `0` scored mutants |
| `mutmut` | Deterministic JSON (any of 3 forms): (a) flat summary `{ killed, survived, timeout?, suspicious?, skipped?, no_tests?, not_checked?, compile_error? }`; (b) `{ mutants: [{ status }] }`; (c) `{ results: { "<id>": "<status>" } }` | `killed -> killed`, `survived \| suspicious -> survived`, `timeout -> timeout`, `no_tests \| nocoverage -> noCoverage`, `compile_error \| typecheck_failed \| segfault -> compileError`, `skipped \| not_checked -> ignored` (case-insensitive) | Prototype keys, unrecognized JSON object (none of the 3 forms), negative / fractional / non-finite counts, unknown status string, `0` scored mutants |
| `cargo-mutants` | `mutants.out/outcomes.json`: `{ outcomes: [{ scenario: "Baseline" \| { Mutant: { package?, file? } }, summary: "..." }] }` | `CaughtMutant -> killed`, `MissedMutant -> survived`, `Timeout -> timeout`, `Unviable -> compileError`, `Skipped -> ignored`. Entry with `scenario === "Baseline"` skipped when `summary === "Success"` (fails closed if baseline failed!) | Prototype keys, missing/non-array `outcomes`, failed `Baseline` scenario, unknown `summary`, `0` scored mutants |
| `gremlins` | Gremlins JSON: `{ files: [{ file_name?, mutations: [{ status }] }] }` (or flat summary `{ killed, lived, timed_out?, not_covered?, not_viable?, skipped? }`) | `KILLED -> killed`, `LIVED -> survived`, `TIMED_OUT -> timeout`, `NOT_COVERED -> noCoverage`, `NOT_VIABLE -> compileError`, `SKIPPED \| RUNNABLE -> ignored` | Prototype keys, missing `files` array and no recognized flat summary keys, non-array `mutations`, negative/non-integer flat counts, unknown `status`, `0` scored mutants |

**Zero-Dependency XXE-Free PITest XML Parser (`parsePitestXmlReport`)**:
1. Check `Buffer.byteLength(rawXml, 'utf-8') <= MAX_MUTATION_REPORT_BYTES`.
2. Strip optional UTF-8 BOM (`\uFEFF`) and leading XML prolog `<?xml ... ?>`.
3. **Reject DTD/Entities**: Fail closed immediately if content matches `/<!\s*(?:DOCTYPE|ENTITY|ELEMENT|ATTLIST)\b/i` or contains `SYSTEM` / `PUBLIC` inside any `<!...>` declaration, or any entity reference `&([A-Za-z_][A-Za-z0-9._-]*);` outside the 5 XML built-ins (`amp`, `lt`, `gt`, `quot`, `apos`).
4. **Structural Validation**: Confirm root opens with `<mutations\b[^>]*>` and terminates cleanly with `</mutations>` (rejecting `<mutations/>` with 0 mutants and rejecting truncated tags such as `<mutation detected="true" status="KILLED"` without closing `>` or `</mutation>`).
5. Scan `<mutation\b([^>]*)>` elements linearly (no nested quantifiers -> immune to ReDoS), ensure every non-self-closing `<mutation ...>` has a matching `</mutation>`, extract `status="..."` / `status='...'`, map via frozen `PITEST_STATUS_MAP`, optionally group by `<mutatedClass>` / `<sourceFile>` into deterministic `packages`, and finalize via shared `finalizeMutationSummary`.

### 2.4 Per-Engine Baseline Persistence & CHG-086 Backward Compatibility (`mutation-gate.ts`)

`quality-baseline.json` structure:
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
1. **Strict Validation on Read (`validatePerEngineBaselines`)**: Whenever `quality-baseline.json` is parsed via `parseSafeJsonObject` (which already throws on `__proto__`, `constructor`, `prototype`), if `mutation` is present:
   - Validate top-level `mutation.score` with `isValidMutationScore`.
   - If `mutation.engines !== undefined`: validate `isPlainJsonObject(mutation.engines)`, validate every key via `Object.keys(mutation.engines)` is strictly in `MUTATION_ENGINE_IDS` (unknown engine key -> fail closed `GATE-BLOCKED`), and validate every entry's `score` (`isValidMutationScore`) and integer non-negative counts (`killed`, `survived`, `timeout`, `noCoverage`, `totalMutants`).
2. **Per-Engine Baseline Resolution (`resolveEngineBaselineScore`)**:
   - If `mutation.engines` is present: return `mutation.engines[engine]?.score` (strictly isolated per engine — never borrows another engine's score!).
   - If `mutation.engines` is absent (`undefined`) — i.e., legacy CHG-086 baseline: return `mutation.score` ONLY when `engine === 'stryker-js'`; return `undefined` for other engines.
3. **Non-Destructive Atomic Update (`writePerEngineMutationBaseline`)**:
   - Invoked ONLY when EVERY evaluated engine passes (`GATE-PASSED`) and `options.updateBaseline === true`.
   - Preserves `version`, `generatedAt`, `totalViolations`, `violations[]`, and all sibling `mutation.engines.*` entries for engines not evaluated in this run.
   - If upgrading a legacy CHG-086 baseline (where `existing.mutation` had no `engines` key) by updating a non-`stryker-js` engine, first copies the legacy top-level baseline into `engines['stryker-js']` so the legacy `stryker-js` floor is never lost.
   - Whenever `stryker-js` is among the updated engines, synchronizes top-level `mutation.score`/counts/`packages`/`updatedAt` with the new `stryker-js` summary for 100% CHG-086 consumer parity.
   - Uses `atomicRenameJsonFile` (same-directory unique temp file + direct `fs.renameSync`, no `rmSync`, no `writeFileSync` fallback).
4. **Multi-Engine Result Aggregation**:
   - Single engine evaluated -> top-level `MutationGateResult` fields (`score`, counts, `packages`, `baselineScore`, `reportPath`) equal that engine's values verbatim (100% CHG-086 parity), plus `engine` and `engines: [engineResult]`.
   - Multiple engines evaluated -> `success = engines.every(e => e.success)`, `state = success ? 'GATE-PASSED' : 'GATE-BLOCKED'`, `diagnostics = engines.flatMap(e => e.diagnostics)`, `engines: [...]`. Top-level `score` is the conservative minimum across evaluated engines (`Math.min(...)`, never an average) and ratcheting is strictly per-engine.

### 2.5 `aisdlc doctor` Integration (`packages/core/src/doctor/mutation-tools-check.ts`)
- Add `MutationToolsHealthCheck` registered in `DoctorOrchestrator.runAll` (`packages/core/src/doctor/doctor-service.ts`) under category `'mutation_tools'` (`title: 'Polyglot Mutation Testing Tools'`).
- Detects stacks via `detectMutationEngines(rootDir)` (plus raw TS/JS `package.json` check if Stryker config is present).
- For each detected engine, calls `probeMutationEngineAvailability(engine, rootDir)` (strictly `shell: false`, trusted `PATH` only, rejecting workspace-local shims).
- When a detected engine's tool is unavailable: emits `DiagnosticFinding`:
  - `id: WARN_MUTATION_TOOL_<ENGINE_ID_UPPER_SNAKE>_MISSING` (e.g., `WARN_MUTATION_TOOL_CARGO_MUTANTS_MISSING`)
  - `category: 'mutation_tools'`
  - `status: 'warn'` (non-blocking — never `'fail'`)
  - `message: Mutation engine "${engine}" (stack: ${stack}) tool is not available on trusted PATH.`
  - `remediation`: exact `MUTATION_ENGINE_REGISTRY[engine].installRemediation` string shared with `AISDLC007` (`FR-087-02`, `SB-087-FAIL-2`).
- All finding messages/details pass through `redactSensitiveDiagnostics` + `sanitizeDlpText`.

### 2.6 CLI Subcommand & `verify all` Integration (`packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`)
- Add `.option('-e, --engine <engine>', 'Mutation engine override: stryker-js|stryker-net|pitest|mutmut|cargo-mutants|gremlins')` to `aisdlc verify mutation`.
- Update `emitMutationGateJson` to preserve all CHG-086 top-level fields and include `engines: result.engines` (each item containing `engine`, `state`, `success`, `score`, `baselineScore`, `minMutationScore`, `reportPath`, counts, `diagnostics`).
- Update `printMutationGateText` to print a per-engine summary line (`[PASS|BLOCKED] <engine>: <score>% (baseline: <baseline>%, report: <relPath>)`) alongside diagnostics.
- Update `evaluateConditionalMutationGate` for `aisdlc verify all`:
  - Check `resolveMutationReportCandidate(root, options.policy)` (preserving fail-closed confinement checks on `policy` and `policy.mutation_testing.report_path`) AND check whether ANY default native report exists on disk for auto-detected engines (`findExistingEngineReports(root, policy)`).
  - If neither `--with-mutation` nor any existing default report exists -> return `{ success: true, state: 'SKIPPED' }` (keeps default local `verify all` fast).
  - If any default report exists or `--with-mutation` is passed -> invoke `verifyMutationGate` (passing `reportPath` only when exclusively the single CHG-086 default report exists with 0 detected stacks; otherwise delegating full polyglot evaluation across detected engines with `run: Boolean(options.withMutation && !anyReportExists)`).

---

## 3. Error Handling and Security Mitigation Protocols (`SEC-REQ-087-01`, `SEC-REQ-087-02`)
1. **Closed 6-Engine Allowlist & Static Argument Dispatch (`SEC-REQ-087-01`, `CWE-78`)**:
   - `assertValidMutationEngineId(engine)` accepts ONLY exact members of `MUTATION_ENGINE_IDS`. No user-supplied strings are interpolated into polyglot runner commands or flags (`--mutate`/`--config` remain confined to `stryker-js` with existing `SEC-REQ-086-01` validation).
2. **Trusted System `PATH` Resolution & Windows `.exe`-Only Guard (`SEC-REQ-087-01`, `CWE-426`, `CVE-2024-27980`)**:
   - `resolveSafeMutationBinary(binaryName, realRoot)` splits `process.env.PATH`, rejects empty entries, `.`, relative entries, and any directory inside or equal to `realRoot` (canonicalized via `realpathSync`), so workspace-local shims (`./mvnw`, `./gradlew`, `./dotnet`, `./mutmut`, `./cargo`, `./gremlins`) are NEVER resolved or executed.
   - **Windows Execution Policy**: On `win32`, `resolveSafeMutationBinary` resolves ONLY `<dir>\<binaryName>.exe` on trusted system `PATH` and explicitly rejects `.cmd`, `.bat`, `.ps1`, and workspace shims (guaranteeing `cmd.exe` is never invoked). If no safe native `.exe` exists on trusted `PATH`, both `runMutationEngine` and `probeMutationEngineAvailability` fail closed (`GATE-BLOCKED`, `AISDLC007` with explicit remediation noting `.cmd`/`.bat` shims are disallowed and suggesting installing a native binary or passing `--engine <id> --report <path>`).
   - Every subprocess call (`runMutationEngine`, `probeMutationEngineAvailability`) strictly sets `shell: false`, `env: buildSafeEnvironment(realRoot)`, and `cwd: realRoot`.
3. **Workspace Path Confinement (`SEC-REQ-087-01`, `CWE-22`, `CWE-59`)**:
   - Every auto-detected stack directory, timestamped native report directory, default report path, `--report`, `--baseline`, and `--policy` is confined via `confineWorkspacePath` (`isWithinRealRoot` + `lstatSync` symlink rejection + `realpathSync` + case-insensitive `/^\.git$/i` segment rejection).
4. **XXE-Free PITest XML, Prototype-Safe JSON & Finite Ratchet Bounds (`SEC-REQ-087-02`, `CWE-611`, `CWE-776`, `CWE-1321`, `CWE-20`)**:
   - PITest XML parser rejects `<!DOCTYPE`, `<!ENTITY`, `SYSTEM`, `PUBLIC`, custom entities, and files > 50 MB without external XML libraries.
   - All JSON parsers reject `__proto__`, `constructor`, and `prototype` at any depth; `mutation.engines` keys are allowlist-checked against `MUTATION_ENGINE_IDS`.
   - All mutant counters must be finite non-negative safe integers; all scores must satisfy `Number.isFinite(score) && score >= 0 && score <= 100`. Invalid values fail closed without overwriting `quality-baseline.json`.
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
