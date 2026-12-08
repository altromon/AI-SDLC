---
id: TSK-PLAN-CHG-086
type: task-plan
change-id: CHG-086
title: 'Verifiable Task Breakdown: Blocking Mutation Testing Gate with Stryker (AISDLC007) and CI Ratchet'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 1
  human-review-plan-count: 3
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-086-01
    title: Implement core AISDLC007 mutation gate engine, policy/baseline types, non-destructive writeQualityBaseline preservation, shell-free Stryker runner, path confinement, and safe JSON parser with unit tests
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- mutation-gate quality-gate && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
    implements-contracts:
      - MutationTestingGateContract.verifyMutationGate
      - MutationTestingGateContract.runStrykerMutation
      - MutationTestingGateContract.parseStrykerMutationReport
      - MutationTestingGateContract.writeMutationBaseline
      - MutationTestingGateContract.writeQualityBaseline
    satisfies-requirements:
      - FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
      - SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
  - id: TSK-086-02
    title: Add aisdlc verify mutation CLI subcommand, root verify:mutation script (no version bump), and conditional AISDLC007 integration in aisdlc verify all with CLI unit tests
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- verify && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CLI
      - CMP-CORE
    implements-contracts:
      - CliVerifyMutationContract.runVerifyMutation
      - CliVerifyMutationContract.runVerifyAll
    satisfies-requirements:
      - FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
      - SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
  - id: TSK-086-03
    title: Install Stryker vitest-runner devDependencies (no version bump), regenerate THIRD_PARTY_NOTICES.md, add stryker.config.mjs, update quality-policy.yaml and quality-baseline.json, and wire mutation-testing job in .github/workflows/ci.yml
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: quality-gate
      command-or-criteria: pnpm run verify:licenses && pnpm run verify:mutation -- --report reports/mutation/mutation.json --ratchet
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
    implements-contracts:
      - MutationTestingGateContract.verifyMutationGate
      - CliVerifyMutationContract.runVerifyMutation
    satisfies-requirements:
      - FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE
  - id: TSK-086-04
    title: Author executable BDD step definitions for CHG-086 SB/LC/SEC features emitting fresh verification-evidence.json and verify full test, BDD, typecheck, and quality gate suite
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
      - MutationTestingGateContract.verifyMutationGate
      - CliVerifyMutationContract.runVerifyMutation
      - CliVerifyMutationContract.runVerifyAll
    satisfies-requirements:
      - FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
      - FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
      - FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE
      - SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
supersedes: null
superseded-by: null
---

# Verifiable Task Breakdown: CHG-086

> **Version Freeze Constraint**: Do **NOT** bump version numbers in root `package.json`, `packages/*/package.json`, or `.aisdlc.json` in any task of `CHG-086`.

## 1. Human Autonomy and Governance Classification Matrix

| Autonomy Mode | Badge | Activation Criterion | Agent & Human Behavior |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Bounded BDD step suite authoring and end-to-end verification governed by approved specs (`1` task). | Autonomous execution with full unit, BDD, and Quality Gate verification. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | Core verifier & baseline schema extension, CLI subcommand & `verify all` contract, and Stryker/CI/license configuration (`3` tasks). | Requires Human Gate 1 plan approval prior to implementation. |
| **`AMBIGUOUS`** | 🟠 | Unresolved product or architectural ambiguity (`0` tasks in `CHG-086`). | Blocked until upstream clarification. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Destructive production infrastructure or irreversible key operations (`0` tasks). | Direct human execution only. |

---

## 2. Detailed Task Plan and Verification Criteria

### TSK-086-01: Core Mutation Testing Gate Engine (`AISDLC007`) & Non-Destructive Baseline Persistence
- **ID**: `TSK-086-01`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CORE`
- **Requirements**: `FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET`, `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT`
- **Scope**:
  - Extend `QualityPolicy` (`mutation_testing`) and `QualityBaseline` (`mutation`) in `packages/core/src/types/index.ts`.
  - Update `loadQualityPolicy` and `writeQualityBaseline` in `packages/core/src/verifiers/quality-gate.ts` so AST baseline writes preserve existing `mutation` metadata via same-directory temp file + direct `fs.renameSync` (no prior `rmSync`, no direct `writeFileSync` fallback) and `thresholds.mutation_testing` is parsed from `quality-policy.yaml`.
  - Implement `packages/core/src/verifiers/mutation-gate.ts` (`verifyMutationGate`, `runStrykerMutation`, `parseStrykerMutationReport`, `writeMutationBaseline`) spawning `process.execPath` directly with confined `node_modules/@stryker-mutator/core/bin/stryker` and `['run', resolvedConfig, ...]` (`shell: false`, CVE-2024-27980 safe); comma-split `--mutate` segment validation (strip optional leading `!`, reject empty, leading `-`/`/`, or `..`); canonical `realRoot` confinement (case-insensitive on `win32`) and `/^\.git$/i` segment rejection for `--policy`, `--report`, `--baseline`, `--config`, and `policy.mutation_testing.report_path`; throwing on `__proto__`/`constructor`/`prototype` in reports and `quality-baseline.json`; exact formula `scoredMutants = killed + timeout + survived + noCoverage`, `score = (killed + timeout) / scoredMutants * 100` (`scoredMutants === 0` or invalid `baseline.mutation.score` -> `GATE-BLOCKED`); ratchet precedence `options.ratchet === false ? false : Boolean(options.ratchet || policy.ratchet_mode || policy.mutation_testing?.break_on_regression)`; per-package breakdown (`packages/core`, `packages/cli`, `packages/mcp`); and AST limits CC <= 10, Cognitive <= 15, LOC <= 40, Maintainability >= 50.
  - Export public symbols from `packages/core/src/index.ts` and add comprehensive unit + security tests.
- **Verification**: `pnpm test -- mutation-gate quality-gate && pnpm run typecheck`

### TSK-086-02: CLI `aisdlc verify mutation` and Conditional `aisdlc verify all` Integration
- **ID**: `TSK-086-02`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CLI`, `CMP-CORE`
- **Requirements**: `FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL`, `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT`
- **Scope**:
  - Implement `runVerifyMutation` in `packages/cli/src/commands/verify.ts` and wire `aisdlc verify mutation` in `packages/cli/src/index.ts` supporting `--root`, `--policy`, `--baseline`, `--report`, `--config`, `--mutate`, `--incremental`, `--update-baseline`, `--ratchet`, `--run`, `--json`, and `--format`.
  - Add `"verify:mutation": "tsx packages/cli/src/index.ts verify mutation"` to root `package.json` (**no version bump**).
  - Integrate `AISDLC007` into `aisdlc verify all` (`--with-mutation` or pre-existing `reports/mutation/mutation.json`; fast skip otherwise) and add CLI unit tests.
- **Verification**: `pnpm test -- verify && pnpm run typecheck`

### TSK-086-03: Stryker Dependencies, `stryker.config.mjs`, Policy, Baseline, Notices & CI Workflow
- **ID**: `TSK-086-03`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CORE`, `CMP-CLI`
- **Requirements**: `FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE`
- **Scope**:
  - Install `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` as root `devDependencies` (**no version bump** in `package.json`, `packages/*/package.json`, or `.aisdlc.json`).
  - Regenerate `THIRD_PARTY_NOTICES.md` via `aisdlc verify licenses --notices THIRD_PARTY_NOTICES.md` and confirm 100% license compliance.
  - Create `stryker.config.mjs` targeting `packages/core/src/**/*.ts`, `packages/cli/src/**/*.ts`, and `packages/mcp/src/**/*.ts` with `testRunner: "vitest"`, `coverageAnalysis: "perTest"`, JSON/HTML/clear-text reporters (`reports/mutation/mutation.json`), and incremental file `reports/mutation/stryker-incremental.json`.
  - Add `thresholds.mutation_testing` to `quality-policy.yaml` and register initial mutation baseline in `quality-baseline.json` (preserving all 905 existing AST violations).
  - Add `'release/*'` to `on.push.branches` in `.github/workflows/ci.yml` and add a dedicated `mutation-testing` job using `--incremental` + `actions/cache@v4` (`key: stryker-incremental-${{ runner.os }}-${{ hashFiles('pnpm-lock.yaml', 'stryker.config.mjs', 'vitest.config.*') }}-${{ github.ref_name }}-${{ github.sha }}` with `restore-keys` pinned to OS + config/lockfile hash prefix) on PRs, and a full run (no `--incremental`) on `push` to `main` / `release/*`.
- **Verification**: `pnpm run verify:licenses && pnpm run verify:mutation -- --report reports/mutation/mutation.json --ratchet`

### TSK-086-04: Executable BDD Steps, Fresh Verification Evidence & Full Gate Suite
- **ID**: `TSK-086-04`
- **Autonomy Mode**: `AUTONOMOUS` 🟢
- **Components**: `CMP-CORE`, `CMP-CLI`
- **Requirements**: `FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET`, `FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL`, `FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE`, `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT`
- **Scope**:
  - Extract canonical `.feature` files from `SB-086-*`, `LC-086-*`, and `SEC-REQ-086-01`, author executable Cucumber BDD step definitions, emit fresh `reports/verification-evidence.json`, and confirm all unit, BDD, typecheck, and Quality Gates pass with zero regressions.
- **Verification**: `pnpm test && pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck`

---

## 3. Revision History

| Version | Date | Author / Agent | Change Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-08 | agent-system-architect | Complete verifiable task plan (TSK-086-01..04) with governance classification and version-freeze constraint | CHG-086 |
