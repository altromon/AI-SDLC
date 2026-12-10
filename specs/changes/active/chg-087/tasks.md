---
id: TSK-PLAN-CHG-087
type: task-plan
change-id: CHG-087
title: 'Verifiable Task Breakdown: Polyglot Mutation Testing Engines for Gate AISDLC007'
version: 1.1.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 1
  human-review-plan-count: 3
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-087-01
    title: Implement core polyglot mutation types, deterministic 6-engine report normalizers (including zero-dependency XXE-free PITest XML parser), and per-engine mutation.engines.<engine> baseline ratchet with CHG-086 legacy compatibility and unit/security tests
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- mutation-normalizers mutation-gate && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
    implements-contracts:
      - PolyglotMutationNormalizerContract.assertValidMutationEngineId
      - PolyglotMutationNormalizerContract.normalizeMutationReport
      - PolyglotMutationNormalizerContract.parsePitestXmlReport
      - PolyglotMutationNormalizerContract.parseMutmutReport
      - PolyglotMutationNormalizerContract.parseCargoMutantsReport
      - PolyglotMutationNormalizerContract.parseGremlinsReport
      - PerEngineMutationRatchetContract.validatePerEngineBaselines
      - PerEngineMutationRatchetContract.resolveEngineBaselineScore
      - PerEngineMutationRatchetContract.writePerEngineMutationBaseline
    satisfies-requirements:
      - FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
      - SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
  - id: TSK-087-02
    title: Implement static 6-engine registry, symlink-safe stack detector, shell-free trusted-PATH runner (Windows .exe-only), multi-engine verifyMutationGate orchestration, and aisdlc doctor mutation_tools health check with unit/security tests
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- mutation-runner mutation-gate doctor && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
    implements-contracts:
      - PolyglotMutationRunnerContract.detectMutationEngines
      - PolyglotMutationRunnerContract.detectMutationEngineTargets
      - PolyglotMutationRunnerContract.resolveMutationEngineReportPath
      - PolyglotMutationRunnerContract.resolveSafeMutationBinary
      - PolyglotMutationRunnerContract.buildSafeMutationEnvironment
      - PolyglotMutationRunnerContract.probeMutationEngineAvailability
      - PolyglotMutationRunnerContract.runMutationEngine
      - PerEngineMutationRatchetContract.shouldRunMutationEngine
      - PerEngineMutationRatchetContract.verifyMutationGate
      - PerEngineMutationRatchetContract.MutationToolsHealthCheck.inspect
    satisfies-requirements:
      - FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
      - FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
      - SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
      - SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
  - id: TSK-087-03
    title: Wire --engine override, per-engine text/JSON output, polyglot conditional verify all evaluation, and doctor mutation_tools display in @aisdlc/cli with CLI unit tests (no version bump)
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- verify-mutation-cli doctor && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CLI
      - CMP-CORE
    implements-contracts:
      - CliPolyglotVerifyMutationContract.runVerifyMutation
      - CliPolyglotVerifyMutationContract.evaluateConditionalMutationGate
      - CliPolyglotVerifyMutationContract.runDoctor
    satisfies-requirements:
      - FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
      - FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
      - SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
  - id: TSK-087-04
    title: Author executable BDD step definitions for CHG-087 SB/LC/SEC features using deterministic fixtures (no local tools required), emit fresh verification-evidence.json, and verify full test, BDD, typecheck, and quality gate suite
    complexity: MEDIUM
    risk-level: MEDIUM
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
      - PolyglotMutationNormalizerContract.normalizeMutationReport
      - PolyglotMutationRunnerContract.detectMutationEngines
      - PolyglotMutationRunnerContract.detectMutationEngineTargets
      - PerEngineMutationRatchetContract.shouldRunMutationEngine
      - PerEngineMutationRatchetContract.verifyMutationGate
      - PerEngineMutationRatchetContract.MutationToolsHealthCheck.inspect
      - CliPolyglotVerifyMutationContract.runVerifyMutation
      - CliPolyglotVerifyMutationContract.evaluateConditionalMutationGate
      - CliPolyglotVerifyMutationContract.runDoctor
    satisfies-requirements:
      - FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
      - FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
      - SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
      - SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
supersedes: null
superseded-by: null
---

# Verifiable Task Breakdown: CHG-087

> **Version Freeze Constraint**: Do **NOT** bump version numbers in root `package.json`, `packages/*/package.json`, or `.aisdlc.json` in any task of `CHG-087`. **Zero new npm dependencies** are permitted.

## 1. Human Autonomy and Governance Classification Matrix

| Autonomy Mode | Badge | Activation Criterion | Agent & Human Behavior |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Bounded BDD step suite authoring and end-to-end verification governed by approved specs (`1` task). | Autonomous execution with full unit, BDD, and Quality Gate verification. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | Core polyglot normalizers & per-engine baseline schema, safe runner/stack detector/`doctor` check, and CLI `--engine`/`verify all` contract (`3` tasks). | Requires Human Gate 1 plan approval prior to implementation. |
| **`AMBIGUOUS`** | 🟠 | Unresolved product or architectural ambiguity (`0` tasks in `CHG-087`). | Blocked until upstream clarification. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Destructive production infrastructure or irreversible key operations (`0` tasks). | Direct human execution only. |

---

## 2. Detailed Task Plan and Verification Criteria

### TSK-087-01: Polyglot Mutation Normalizers & Per-Engine Baseline Ratchet (`CMP-CORE`)
- **ID**: `TSK-087-01`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CORE`
- **Requirements**: `FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET`, `SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET`
- **Scope**:
  - Extend `packages/core/src/types/index.ts` with `MUTATION_ENGINE_IDS`, `MutationEngineId`, `MutationEngineTarget`, `PerEngineMutationBaseline`, `MutationReportSummary extends PerEngineMutationBaseline`, optional legacy top-level fields + `engines?` on `MutationBaseline`, `MutationEngineResult`, and backward-compatible extensions on `MutationDiagnostic`, `MutationGateOptions`, and `MutationGateResult`.
  - Implement `packages/core/src/verifiers/mutation-normalizers.ts` with `assertValidMutationEngineId`, pre-read `statSync` regular-file + 50 MB guard (`readConfinedMutationReport`), `normalizeMutationReport`, prototype-safe `ReadonlyMap` status tables, zero-dependency linear O(n) quote-aware XXE/ReDoS-free `parsePitestXmlReport` (linear `<!--...-->` strip, reject any remaining `<!`, reject non-builtin `&...;` / `%...;`, strict `<mutations>...</mutations>` root check), prototype-safe `parseMutmutReport` (3 JSON shapes + deterministic `mutmut results` v2/v3 CLI text parser), `parseCargoMutantsReport` (`summary: "Success"` permitted strictly when `scenario === "Baseline"`), `parseGremlinsReport` (space/hyphen-normalized statuses + `mutants_*` top-level summary fields), and shared Mutation Testing Elements JSON normalization for `stryker-js`/`stryker-net` enforcing finite non-negative integer counts and `score = (killed + timeout) / (killed + timeout + survived + noCoverage) * 100` (0 scored mutants -> fail closed).
  - Add strict `validatePerEngineBaselines` (non-empty allowlisted `engines`, finite `[0, 100]` scores & `packages`, non-negative safe integers), `resolveEngineBaselineScore` (conflict detection between top-level `mutation.score` and `engines['stryker-js'].score`, legacy fallback strictly for `stryker-js`), and single atomic post-loop `writePerEngineMutationBaseline` in `packages/core/src/verifiers/mutation-gate.ts` preserving AST `violations[]`, migrating legacy `stryker-js`, and populating top-level legacy fields ONLY when `stryker-js` exists.
  - Export public APIs from `packages/core/src/index.ts` and add realistic fixture unit + security tests (XXE, Billion Laughs, comment/CDATA spoofing, `>` inside quoted XML attrs, >50 MB pre-read rejection, prototype pollution, NaN/Infinity/negative counts, `stryker-js` baseline conflict, legacy CHG-086 compat).
- **Verification**: `pnpm test -- mutation-normalizers mutation-gate && pnpm run typecheck`

### TSK-087-02: Polyglot Stack Detector, Safe Runner, Multi-Engine Gate & Doctor Check (`CMP-CORE`)
- **ID**: `TSK-087-02`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CORE`
- **Requirements**: `FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET`, `FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR`, `SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT`, `SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET`
- **Scope**:
  - Implement `packages/core/src/verifiers/mutation-runner.ts` with prototype-safe `ReadonlyMap` `MUTATION_ENGINE_REGISTRY` (including per-engine `acceptableExitCodes` and `cargo` `['mutants']`), shallow symlink-safe confined `detectMutationEngineTargets` / `detectMutationEngines` (aligned with `POLYGLOT_EXCLUDED_DIR_SET` + `StrykerOutput`, `mutants.out`, `fixtures`, `scratch`, `out`, `.agent`, `.github`, tracking confined `stackRoot` per engine), confined `resolveMutationEngineReportPath(engine, realRoot, stackRoot?, policy?)` (checking `<stackRoot>` first then `<realRoot>`, confining parent dirs before `readdirSync` and filtering timestamped subdirs to those containing the target report file before reverse-sorting), hardened `resolveSafeMutationBinary` (case-insensitive Windows `PATH`, `realpathSync` on both dir and binary, `.exe`-only, zero `.cmd`/`.bat`/`.ps1`/`.com`/workspace shims, `stryker-js` confined workspace entrypoint via `process.execPath`), dedicated `buildSafeMutationEnvironment(realRoot)` (strips all `PATH` entries inside `realRoot` and omits `ComSpec`/`COMSPEC`), bounded `probeMutationEngineAvailability` (`timeout` default 2000ms, `windowsHide: true`, `maxBuffer: 64 * 1024`), and shell-free `runMutationEngine(engine, realRoot, options?, stackRoot?)` with report freshness (`mtimeMs`) verification, confined `gremlins` parent dir creation, and `mutmut results` stdout capture into confined `reports/mutation/mutmut.json`.
  - Upgrade `verifyMutationGate` in `packages/core/src/verifiers/mutation-gate.ts` with deterministic 3-state `shouldRunMutationEngine` execution precedence, pure multi-engine evaluation loop followed by ONE single atomic post-loop `writePerEngineMutationBaseline` only when ALL pass and `--update-baseline` is set, actionable hint when `--report` without `--engine` fails `parseStrykerMutationReport`, fail-closed on 0 detected stacks, and `quality-policy.yaml` AST compliance (CC <= 10, Cognitive <= 15, LOC <= 40, Maintainability >= 50).
  - Add `'mutation_tools'` to `DiagnosticCategory` (`packages/core/src/types/doctor.ts`), implement `MutationToolsHealthCheck` (`packages/core/src/doctor/mutation-tools-check.ts`) using exact `detectMutationEngineTargets` parity and bounded `probeMutationEngineAvailability`, wire it into `DoctorOrchestrator` (`packages/core/src/doctor/doctor-service.ts`), and export from `packages/core/src/doctor/index.ts` & `packages/core/src/index.ts` reporting missing stack mutation tools at non-blocking `'warn'` severity with the exact same remediation as `AISDLC007`.
  - Add unit + security tests covering `--engine` injection, subdirectory `PATH` hijack & symlink binary escape, Windows `.cmd`/`.bat` rejection, `ComSpec` omission, confined `stackRoot` propagation, stale-report freshness guard, multi-stack pure evaluation + single atomic post-loop write, and `aisdlc doctor` `mutation_tools` output.
- **Verification**: `pnpm test -- mutation-runner mutation-gate doctor && pnpm run typecheck`

### TSK-087-03: CLI `--engine` Override, Per-Engine Reporting & Conditional `verify all` (`CMP-CLI`)
- **ID**: `TSK-087-03`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CLI`, `CMP-CORE`
- **Requirements**: `FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET`, `FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR`, `SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT`
- **Scope**:
  - Wire `-e, --engine <engine>` on `aisdlc verify mutation` in `packages/cli/src/index.ts` and forward `engine` through `runVerifyMutation` in `packages/cli/src/commands/verify.ts`.
  - Extend `emitMutationGateJson` and `printMutationGateText` to emit per-engine score, baseline, verdict, report path, and diagnostics while preserving all CHG-086 JSON fields verbatim.
  - Update `evaluateConditionalMutationGate` in `packages/cli/src/commands/verify.ts` so `aisdlc verify all --with-mutation` invokes `verifyMutationGate(..., { run: true })` (fresh execution across detected engines), whereas default local `aisdlc verify all` inspects detected stacks plus legacy `reports/mutation/mutation.json` and evaluates ONLY engines whose confined default native report already exists on disk (`run: false`), returning `SKIPPED` when zero default native reports exist (never spawning runners and never failing closed on a sibling stack without a report).
  - Add CLI unit tests covering `--engine` nominal/invalid values, multi-engine JSON/text output, `verify all` polyglot detection, and `runDoctor` `mutation_tools` output (**no version bump**).
- **Verification**: `pnpm test -- verify-mutation-cli doctor && pnpm run typecheck`

### TSK-087-04: Executable BDD Steps, Fresh Verification Evidence & Full Gate Suite (`CMP-CORE`, `CMP-CLI`)
- **ID**: `TSK-087-04`
- **Autonomy Mode**: `AUTONOMOUS` 🟢
- **Components**: `CMP-CORE`, `CMP-CLI`
- **Requirements**: `FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET`, `FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR`, `SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT`, `SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET`
- **Scope**:
  - Extract canonical `.feature` files from `SB-087-*`, `LC-087-*`, `SEC-REQ-087-01`, and `SEC-REQ-087-02`, implement executable Cucumber BDD step definitions using deterministic report fixtures (requiring zero local mutation tools), emit fresh `reports/verification-evidence.json`, and verify full unit, BDD, typecheck, and all Quality Gates pass with zero regressions and zero version bumps.
- **Verification**: `pnpm test && pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck`

---

## 3. Revision History

| Version | Date | Author / Agente | Change Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-10 | agent-system-architect | Complete verifiable task plan (TSK-087-01..04) with 100% contract/requirement/component coverage and version-freeze constraint | CHG-087 |
| **1.1.0** | 2026-12-10 | agent-system-architect | Checkpoint 1 Round 1 remediation: synced updated contract methods (`detectMutationEngineTargets`, `buildSafeMutationEnvironment`, `shouldRunMutationEngine`, `validatePerEngineBaselines`) and hardened technical scopes with `design.md` v1.1.0 | CHG-087 |
