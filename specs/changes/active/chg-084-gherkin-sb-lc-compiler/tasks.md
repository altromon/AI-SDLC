---
id: TSK-PLAN-CHG-084-GHERKIN-SB-LC-COMPILER
type: task-plan
change-id: CHG-084-GHERKIN-SB-LC-COMPILER
title: 'Verifiable Task Breakdown: Gherkin SB/LC Compiler, Sneak Paths, Verification Evidence and Root BDD CI'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 2
  human-review-plan-count: 4
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-084-01
    title: Implement deterministic SB-* and active LC-* sneak-path Gherkin compiler with en/es headers, escaping, lstat path confinement, and 5-language polyglot scaffolding alignment
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- gherkin-compiler gherkin-scaffold polyglot-registry
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
    implements-contracts:
      - GherkinSbLcCompilerContract.compileStructuredBehaviourFeature
      - GherkinSbLcCompilerContract.computeLifecycleSneakPaths
      - GherkinSbLcCompilerContract.compileLifecycleSneakPathFeature
      - GherkinSbLcCompilerContract.assertConfinedOutputPath
      - GherkinSbLcCompilerContract.sanitizeGherkinLine
      - GherkinSbLcCompilerContract.escapeGherkinTableCell
      - BddCliGateContract.runGherkinExtract
    satisfies-requirements:
      - FR-084-01-SB-LC-GHERKIN-COMPILER
      - SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
      - PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
  - id: TSK-084-02
    title: Implement ReDoS-safe 5-language AISDLC005 step verifier blocking undefined, ambiguous, and pending steps in verify gherkin
    complexity: HIGH
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- gherkin-step-verifier gherkin
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
    implements-contracts:
      - PolyglotStepVerifierContract.isSafeStepRegex
      - PolyglotStepVerifierContract.parsePolyglotStepDefinitions
      - PolyglotStepVerifierContract.verifyFeatureStepBindings
      - BddCliGateContract.runVerifyGherkin
    satisfies-requirements:
      - FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
      - SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
      - PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
  - id: TSK-084-03
    title: Emit tamper-evident pdac-verification-evidence/v1alpha1 in bdd-runner with shell-free git revision, raw-LF SHA-256 digests, and lstat no-symlink confinement
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- bdd-runner
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
    implements-contracts:
      - BddVerificationEvidenceContract.parseTableRowCells
      - BddVerificationEvidenceContract.buildVerificationEvidence
      - BddVerificationEvidenceContract.writeVerificationEvidence
      - BddVerificationEvidenceContract.appendVerificationEvidenceResults
    satisfies-requirements:
      - FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
      - SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
      - SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
      - PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
  - id: TSK-084-04
    title: Enforce AISDLC006 and PRODUCT080-PRODUCT081 verification-evidence freshness and schema gate in verify testing and CLI JSON/text output
    complexity: MEDIUM
    risk-level: HIGH
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- validators-citations-evidence testing-coverage verify
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
      - CMP-CORE
      - CMP-CLI
    implements-contracts:
      - VerificationEvidenceGateContract.verifyVerificationEvidenceFile
      - BddCliGateContract.runVerifyTesting
    satisfies-requirements:
      - FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
      - SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
      - PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
  - id: TSK-084-05
    title: Author executable root BDD step runners for CHG-084 compiled SB/LC features emitting fresh root and sentinel-core verification-evidence.json
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: AUTONOMOUS
    verification:
      method: cucumber-bdd
      command-or-criteria: pnpm run test:bdd && pnpm run verify:testing
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
    implements-contracts:
      - BddVerificationEvidenceContract.writeVerificationEvidence
      - PolyglotStepVerifierContract.verifyFeatureStepBindings
    satisfies-requirements:
      - FR-084-01-SB-LC-GHERKIN-COMPILER
      - FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
      - FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
      - FR-084-04-ROOT-BDD-CI-WIRING
      - PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
  - id: TSK-084-06
    title: Wire root tests/steps and examples/sentinel-core into vitest.config.ts, package.json test:bdd, and .github/workflows/ci.yml prior to verify all
    complexity: LOW
    risk-level: MEDIUM
    autonomy-mode: AUTONOMOUS
    verification:
      method: quality-gate
      command-or-criteria: pnpm run test:bdd && pnpm run verify:all && pnpm run verify:example
    assigned-to: agent-devops
    status: COMPLETED
    implements-components:
      - CMP-CLI
    implements-contracts:
      - BddCliGateContract.runVerifyGherkin
      - BddCliGateContract.runVerifyTesting
    satisfies-requirements:
      - FR-084-04-ROOT-BDD-CI-WIRING
      - SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
      - PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
supersedes: null
superseded-by: null
---

# Verifiable Task Breakdown: CHG-084-GHERKIN-SB-LC-COMPILER

## 1. Human Autonomy and Governance Classification Matrix

| Autonomy Mode | Badge | Activation Criterion | Agent & Human Behavior |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Bounded BDD step suite authoring and CI/Vitest wiring governed by approved specs. | Autonomous execution with full unit, BDD, and Quality Gate verification. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | Compiler security escaping, ReDoS regex hardening, cryptographic evidence verification, and gate semantics. | Requires Human Gate 1 plan approval prior to implementation. |
| **`AMBIGUOUS`** | 🟠 | Unresolved product or architectural ambiguity (`0` tasks in `CHG-084`). | Blocked until upstream clarification. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Destructive production infrastructure or irreversible key operations (`0` tasks). | Direct human execution only. |

---

## 2. Detailed Atomic Tasks, Touch-Scope & Verification Checkpoints

### `TSK-084-01`: Deterministic `SB-*` & Active `LC-*` Sneak-Path Compiler + 5-Language Polyglot Scaffolding
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`, `CMP-CLI`
- **Scope**: Implement `packages/core/src/verifiers/gherkin-compiler.ts` (`compileStructuredBehaviourFeature`, `computeLifecycleSneakPaths`, `compileLifecycleSneakPathFeature`, `sanitizeGherkinLine` stripping `\r`, `\n`, `\u2028`, `\u2029`, `\u0085`, `escapeGherkinTableCell`, `assertConfinedOutputPath`, clean omission of `Given`/`Dado` when optional `SB.given` is absent/empty), integrate it into `gherkin.ts` alongside legacy fenced ```` ```gherkin ```` extraction while removing/narrowing blanket fail-open `catch {}` blocks in `extractGherkinFeatures` so confinement (`ERR_PATH_TRAVERSAL_DETECTED`, `ERR_SYMLINK_FORBIDDEN`), invalid tags, and malformed `SB-*`/`LC-*` errors ALWAYS return `success: false` (exit `1`), pair `BddCliGateContract.runGherkinExtract` in `packages/cli/src/commands/gherkin.ts`, add canonical language aliases (`typescript`, `python`, `rust`, `csharp`) in `polyglot-registry.ts`, and update `gherkin-scaffold.ts` / `gherkin-auto-scaffold.ts` so all 5 polyglot languages generate valid parameterized step definitions for `<state>`/`<trigger>` `Scenario Outline` placeholders under `lstat` no-symlink confinement and host-path/PII-free headers.
- **files-touched**:
  - `packages/core/src/verifiers/gherkin-compiler.ts`
  - `packages/core/src/verifiers/gherkin.ts`
  - `packages/core/src/verifiers/gherkin-scaffold.ts`
  - `packages/core/src/verifiers/gherkin-auto-scaffold.ts`
  - `packages/core/src/verifiers/polyglot-registry.ts`
  - `packages/core/src/index.ts`
  - `packages/cli/src/commands/gherkin.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- gherkin-compiler gherkin-scaffold polyglot-registry`

### `TSK-084-02`: ReDoS-Safe Linear-Scanner 5-Language `AISDLC005` Step Verifier & CLI Gate
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`, `CMP-CLI`
- **Scope**: Implement `packages/core/src/verifiers/gherkin-step-verifier.ts` (`isSafeStepRegex` using a **linear single-pass parenthesis-stack scanner** rejecting nested group quantifiers at any depth, unbounded or `n > 32` `{m,n}` quantifiers, backreferences `\1`–`\9`/`\k<`, lookarounds `(?=`, `(?!`, `(?<=`, `(?<!`, and `> 2` adjacent overlapping unbounded quantifiers, emitting explicit blocking `AISDLC005` on rejected patterns; `parsePolyglotStepDefinitions` classifying empty/comment-only/no-op bodies and language-aware pending markers without matching bare `'PENDING'`; `verifyFeatureStepBindings` enforcing 1:1 paired step-file lookup `tests/features/<sub?>/<stem>.feature` -> `tests/steps/<stem>.steps.ts` or polyglot equivalent across `typescript`, `python`, `go`, `rust`, and `csharp`). Wire `AISDLC005` into `checkGherkinInSync` (`gherkin.ts`) with blanket fail-open `catch {}` blocks removed/narrowed, enforcing `AISDLC005` on all compiled `SB-*`/`LC-*` and non-ratcheted `*-084-*`+ features (honoring `LEGACY_PDAC_V5_COMPILED_IDS` and shrink-only `LEGACY_PRE_084_FENCED_STEP_IDS`), and surface `AISDLC005` in `packages/cli/src/commands/verify.ts` using `repoRoot`-relative POSIX paths only.
- **files-touched**:
  - `packages/core/src/verifiers/gherkin-step-verifier.ts`
  - `packages/core/src/verifiers/gherkin.ts`
  - `packages/core/src/types/index.ts`
  - `packages/cli/src/commands/verify.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- gherkin-step-verifier gherkin`

### `TSK-084-03`: Tamper-Evident Atomic `pdac-verification-evidence/v1alpha1` Emission in `bdd-runner.ts`
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`
- **Scope**: Add escape-aware `parseTableRowCells` (unescaping `\|`, `\\`, `\n`) plus `buildVerificationEvidence`, `writeVerificationEvidence`, and `appendVerificationEvidenceResults` in `packages/core/src/verifiers/bdd-runner.ts` emitting `reports/verification-evidence.json` strictly conforming to `schemas/product/verification-evidence.schema.json` using deterministic single-writer atomic replacement (temp file + `fs.renameSync` and fresh reset/truncation at suite start), `execFileSync('git', ['rev-parse', 'HEAD'], { shell: false })`, `contentDigestFile` raw-LF SHA-256 citation digests, `lstat` no-symlink confinement inside `repoRoot`, deterministic `test-id` ordering, and zero PII/host paths.
- **files-touched**:
  - `packages/core/src/verifiers/bdd-runner.ts`
  - `packages/core/src/types/index.ts`
  - `packages/core/src/index.ts`
- **Verification**: `pnpm --filter @aisdlc/core test -- bdd-runner`

### `TSK-084-04`: `AISDLC006` & `PRODUCT080`–`PRODUCT081` Freshness, Revision & Completeness Gate in `verify testing`
- **Mode**: `HUMAN_REVIEW_PLAN` 🟡 | **Owner**: `agent-developer` | **Components**: `CMP-083-PDAC-V03-ENGINE`, `CMP-CORE`, `CMP-CLI`
- **Scope**: Implement `verifyVerificationEvidenceFile` in `packages/core/src/pdac/validators-citations-evidence.ts` enforcing `lstat` no-symlink confinement, $\le 5$ MiB byte cap, prototype-pollution key rejection, closed `verification-evidence.schema.json` validation (`PRODUCT080`, RFC 6901 pointer, zero raw scalar echo), replacing legacy `external-test-id`/`target` checks with canonical `results[].test-id` duplicate detection and `results[].citations[].id` validation against `EVIDENCE_ALLOWED_TARGET_KINDS` (`functional-requirement`, `quality-requirement`, `constraint`, `structured-behaviour`, `domain-lifecycle`, `security-requirement`, `privacy-requirement`) (`PRODUCT081`), `evidence.revision === currentHeadSha` inside Git repos (`0000...` allowed only in non-Git fixtures), workspace completeness invariant requiring every non-ratcheted active `SB-*` to have at least one `passed` citation in `results[]`, and live RFC 0038 raw-LF SHA-256 freshness + `passed`-only checks (`AISDLC006`). Wire into `testing-coverage.ts` and `packages/cli/src/commands/verify.ts`.
- **files-touched**:
  - `packages/core/src/pdac/validators-citations-evidence.ts`
  - `packages/core/src/verifiers/testing-coverage.ts`
  - `packages/cli/src/commands/verify.ts`
- **Verification**: `pnpm test -- validators-citations-evidence testing-coverage verify`

### `TSK-084-05`: Executable Root & Example BDD Step Runners Covering All Non-Ratcheted `SB-*`, Active `LC-*`, and `*-084-*` Features
- **Mode**: `AUTONOMOUS` 🟢 | **Owner**: `agent-developer` | **Components**: `CMP-CORE`, `CMP-CLI`
- **Scope**: Extract/compile ALL non-ratcheted `SB-*` (`SB-083-*`, `SB-084-*`), active `LC-*` (`LC-083-PDAC-LIFECYCLE`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`), and `*-084-*` (`FR-084-*`, `UC-084-*`, `SPEC-CHG-084-*`, `SEC-REQ-084-*`, `PRIV-REQ-084-*`) `.feature` files into `tests/features/`, implement 1:1 paired executable step modules (`tests/steps/<stem>.steps.ts` exporting `registerSteps(registry)`) and Vitest BDD runner(s) (`tests/steps/*.spec.ts`) executing all of them with real assertions against `@aisdlc/core` and atomically emitting fresh root `reports/verification-evidence.json` (clearing stale evidence at suite start) citing every active `SB-*`, `LC-*`, and `FR-084-*`, guaranteeing `aisdlc verify gherkin` exits `0` with ZERO `AISDLC005` violations on this repository. Update `examples/sentinel-core/tests/steps/telemetry.steps.spec.ts` to emit `examples/sentinel-core/reports/verification-evidence.json` atomically without touching root evidence.
- **files-touched**:
  - `tests/features`
  - `tests/steps`
  - `examples/sentinel-core/tests/steps/telemetry.steps.spec.ts`
- **Verification**: `pnpm run test:bdd && pnpm run verify:gherkin && pnpm run verify:testing`

### `TSK-084-06`: Root BDD Suite & CI Pipeline Wiring (`vitest.config.ts`, `package.json`, `.github/workflows/ci.yml`)
- **Mode**: `AUTONOMOUS` 🟢 | **Owner**: `agent-devops` | **Components**: `CMP-CLI`
- **Scope**: Add `'tests/steps/**/*.spec.ts'` to `vitest.config.ts`, update root `package.json` `"test:bdd": "vitest run tests/steps --no-file-parallelism && vitest run examples/sentinel-core/tests/steps --no-file-parallelism"` with deterministic single-writer execution and fail-fast `&&` (no `|| true`), verify `.github/workflows/ci.yml` executes `pnpm run test:bdd` strictly before `node packages/cli/bin/aisdlc.js verify all` without `continue-on-error: true`, and verify zero PII/env leakage in CI logs.
- **files-touched**:
  - `vitest.config.ts`
  - `package.json`
  - `.github/workflows/ci.yml`
- **Verification**: `pnpm run test:bdd && pnpm run verify:all && pnpm run verify:example`
