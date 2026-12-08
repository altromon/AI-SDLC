---
id: DSG-CHG-084-GHERKIN-SB-LC-COMPILER
type: spec-design
change-id: CHG-084-GHERKIN-SB-LC-COMPILER
title: "Technical Design: Gherkin SB/LC Compiler, Sneak Paths, Verification Evidence and Root BDD CI"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-084-GHERKIN-SB-LC-COMPILER"
architecture-component: "CMP-CORE"
architecture-components:
  - "CMP-CORE"
  - "CMP-083-PDAC-V03-ENGINE"
  - "CMP-CLI"
enclave: "SEC-ENC-DMZ"
status: draft
author: "agent-system-architect"
date: "2026-12-08"
contracts:
  - component: "CMP-CORE"
    interface: "GherkinSbLcCompilerContract"
    methods:
      - "compileStructuredBehaviourFeature"
      - "computeLifecycleSneakPaths"
      - "compileLifecycleSneakPathFeature"
      - "assertConfinedOutputPath"
      - "sanitizeGherkinLine"
      - "escapeGherkinTableCell"
  - component: "CMP-CORE"
    interface: "PolyglotStepVerifierContract"
    methods:
      - "isSafeStepRegex"
      - "parsePolyglotStepDefinitions"
      - "verifyFeatureStepBindings"
  - component: "CMP-CORE"
    interface: "BddVerificationEvidenceContract"
    methods:
      - "buildVerificationEvidence"
      - "writeVerificationEvidence"
      - "appendVerificationEvidenceResults"
  - component: "CMP-083-PDAC-V03-ENGINE"
    interface: "VerificationEvidenceGateContract"
    methods:
      - "verifyVerificationEvidenceFile"
  - component: "CMP-CLI"
    interface: "BddCliGateContract"
    methods:
      - "runGherkinExtract"
      - "runVerifyGherkin"
      - "runVerifyTesting"
pdac-scope: cited
citations:
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:b737e1c65d08024de14a57276b92a8840ce5fba502b7cace1be85b5d1da1b5c1
  - id: BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
    digest: sha256:c112270d9fa246bdf723ac504f7e4c3f3ff3ffecea35e383d0294e005119ebe2
  - id: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
    digest: sha256:01c078040b292341cc4b1aa308786f04e9eef5a3ef65eecbc69fdf3c62a1a431
  - id: FR-084-01-SB-LC-GHERKIN-COMPILER
    digest: sha256:5ec84f09f898c160a172ddccbb9a958f835214ae2993248d282ba64adf4b67fd
  - id: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
    digest: sha256:02cb11f3f399c4cbbc937e0447be4ac0ca07432520f02223b8b10893f44dd612
  - id: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
    digest: sha256:5d9afc41e084dd177998205bffc24421728dfd5679b27015eb370ba7bb0ad13f
  - id: FR-084-04-ROOT-BDD-CI-WIRING
    digest: sha256:5db2020c78aedd83104454fe5dad3680c3ff8120196a78334cda7a1b5e8fb14b
  - id: SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
    digest: sha256:f229e24fcb6dd43d7545f14c941296e50253b800ef704373dfb75947c07984cd
  - id: SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
    digest: sha256:03664abbb82264bc72ca857e1a10f10c100c447a7e64b831ba1ac4a59f3b9cee
  - id: SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
    digest: sha256:65a9bc001709f507fe103dd72d283bd03dfe866f7740b8d98feac8e4bdc039e9
  - id: PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
    digest: sha256:1947a2a7957e18420ffab419f5da5dcda2bbc39b2ef0b0c4142814ed118ef52f
  - id: CMP-CORE
    digest: sha256:9f51e4fdc641f3272a523277a72418b86166aa63bc89c54b03666caf39a61e53
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:09b7aa049377b0323cb544dc376d6807b19bbdefeeb9e7565e4962787a2a4d35
  - id: CMP-CLI
    digest: sha256:f729554cf4c1ec0e604ac3c9404e1e468d2a0cc89d702be6fb3944e222a56d63
  - id: ADR-084-01-SB-LC-GHERKIN-COMPILER-AND-VERIFICATION-EVIDENCE
    digest: sha256:9b3288ca00f31ee0df9b56a08f71bdb03e1dd17bee84dbac684cc385e558ac30
---

# Technical Design: CHG-084-GHERKIN-SB-LC-COMPILER

## 1. Hexagonal Architecture Mapping, Zero Trust Enclave & AST Quality Decomposition
Per `ADR-084-01-SB-LC-GHERKIN-COMPILER-AND-VERIFICATION-EVIDENCE`, `CHG-084` spans `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, and `CMP-CLI` inside enclave `SEC-ENC-DMZ`, strictly following **Hexagonal Architecture (Ports & Adapters)** and **Simplicity First (YAGNI)** with pure standalone TypeScript modules respecting `quality-policy.yaml` (**Cyclomatic $\le 10$**, **Cognitive $\le 15$**, **Maintainability $\ge 50$**, **Function Length $\le 40$ lines**):

| Layer / Component | Module Path | Single Responsibility |
| :--- | :--- | :--- |
| **Domain Core (`CMP-CORE`)** | `packages/core/src/verifiers/gherkin-compiler.ts` | Pure deterministic `SB-*` & active `LC-*` sneak-path compiler (`compileStructuredBehaviourFeature`, `computeLifecycleSneakPaths`, `compileLifecycleSneakPathFeature`), `# language: en\|es` resolution, Gherkin line/table escaping (`sanitizeGherkinLine`, `escapeGherkinTableCell`), strict tag regex (`^@[A-Za-z0-9_-]+$`), and `lstat` no-symlink path confinement (`assertConfinedOutputPath`). |
| **Domain Core (`CMP-CORE`)** | `packages/core/src/verifiers/gherkin-step-verifier.ts` | Pure ReDoS-safe 5-language (`ts`, `py`, `go`, `rs`, `cs`) step definition parser and `AISDLC005` matcher (`isSafeStepRegex`, `parsePolyglotStepDefinitions`, `verifyFeatureStepBindings`) detecting `undefined`, `ambiguous`, and `pending` step bodies across expanded `Scenario Outline` rows. |
| **Domain Core (`CMP-CORE`)** | `packages/core/src/verifiers/gherkin.ts`, `gherkin-scaffold.ts`, `gherkin-auto-scaffold.ts`, `polyglot-registry.ts` | Integrates `SB-*`/`LC-*` compilation alongside backward-compatible legacy fenced-block extraction, wires `AISDLC005` into `checkGherkinInSync` (honoring `pdac-v5-ratchet.json` for frozen legacy IDs only), adds full-name aliases (`typescript`, `python`, `rust`, `csharp`) in `polyglot-registry.ts`, and aligns 5-language scaffolding for `<state>`/`<trigger>` placeholders with confined writes. |
| **Domain Core (`CMP-CORE`)** | `packages/core/src/verifiers/bdd-runner.ts` | Adds `buildVerificationEvidence`, `writeVerificationEvidence`, and `appendVerificationEvidenceResults` emitting `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`) with `execFileSync('git', ['rev-parse', 'HEAD'], { shell: false })`, `contentDigestBytes` raw-LF SHA-256 digests, `lstat` no-symlink confinement, and zero PII/host paths. |
| **Domain Core (`CMP-083-PDAC-V03-ENGINE`)** | `packages/core/src/pdac/validators-citations-evidence.ts` & `packages/core/src/verifiers/testing-coverage.ts` | Implements `verifyVerificationEvidenceFile` (bounded byte cap $\le 5$ MiB, prototype-safe JSON parse, `lstat` no-symlink guard, closed `verification-evidence.schema.json` -> `PRODUCT080`, duplicate `test-id`/disallowed target kind -> `PRODUCT081`, missing file/non-`passed` outcome/live raw-LF SHA-256 freshness -> `AISDLC006`) and wires it into `verifyTestingCoverage`. |
| **Driving CLI Adapter (`CMP-CLI`)** | `packages/cli/src/commands/{gherkin,verify}.ts` | Surfaces `AISDLC005`, `AISDLC006`, and `PRODUCT080`–`PRODUCT081` diagnostics in both text and `--json` outputs using `repoRoot`-relative POSIX paths only (`PRIV-REQ-084-01`). |
| **BDD Runner & CI Wiring (`DevOps / Tests`)** | `vitest.config.ts`, `package.json`, `.github/workflows/ci.yml`, `tests/steps/*.steps.spec.ts` | Includes `tests/steps/**/*.spec.ts` in Vitest, executes executable root BDD step runners emitting fresh `reports/verification-evidence.json`, chains `"test:bdd": "vitest run tests/steps && vitest run examples/sentinel-core/tests/steps"`, and enforces `pnpm run test:bdd` strictly before `verify all` in CI. |

### 1.1 Component & Sequence Diagrams (Mermaid)

```mermaid
flowchart LR
    subgraph CLI["CMP-CLI (@aisdlc/cli)"]
        EXTRACT["aisdlc gherkin extract"]
        V_GHERK["aisdlc verify gherkin (AISDLC005)"]
        V_TEST["aisdlc verify testing (AISDLC006, PRODUCT080-081)"]
    end

    subgraph CORE["CMP-CORE (@aisdlc/core)"]
        COMP["gherkin-compiler.ts (SB-* & LC-* Sneak Paths)"]
        STEP_V["gherkin-step-verifier.ts (5-Lang ReDoS-Safe Matcher)"]
        SCAF["gherkin-scaffold.ts + polyglot-registry.ts"]
        BDD["bdd-runner.ts (Verification Evidence Emitter)"]
    end

    subgraph PDAC["CMP-083-PDAC-V03-ENGINE"]
        EV_VAL["validators-citations-evidence.ts + testing-coverage.ts"]
        DIG["pdac/digest.ts (RFC 0038 raw-LF SHA-256)"]
        RAT["pdac/v5-ratchet.ts (Legacy Ratchet Boundary)"]
    end

    EXTRACT --> COMP
    EXTRACT --> SCAF
    V_GHERK --> COMP
    V_GHERK --> STEP_V
    STEP_V --> RAT
    BDD --> DIG
    V_TEST --> EV_VAL
    EV_VAL --> DIG
```

```mermaid
sequenceDiagram
    actor CI as ACT-HUMAN-ENGINEER / GitHub Actions CI
    participant CLI as CMP-CLI
    participant Core as CMP-CORE (Compiler & BDD Runner)
    participant Gate as CMP-083-PDAC-V03-ENGINE

    CI->>CLI: aisdlc gherkin extract
    CLI->>Core: compileStructuredBehaviourFeature() + compileLifecycleSneakPathFeature()
    Core-->>CLI: Byte-identical LF .feature files (# language: en|es, @LC-* @invalid @sneak-path)

    CI->>CLI: aisdlc verify gherkin
    CLI->>Core: verifyFeatureStepBindings() across TS/Py/Go/Rust/C# (ReDoS-safe)
    Core-->>CLI: 0 AISDLC005 (or exit 1 on undefined/ambiguous/pending)

    CI->>Core: pnpm run test:bdd (root tests/steps && examples/sentinel-core/tests/steps)
    Core->>Core: executeBddFeature() + writeVerificationEvidence() (lstat confined, raw-LF SHA-256)
    Core-->>CI: reports/verification-evidence.json (pdac-verification-evidence/v1alpha1)

    CI->>CLI: aisdlc verify testing (or aisdlc verify all)
    CLI->>Gate: verifyVerificationEvidenceFile()
    Gate-->>CLI: 0 AISDLC006 & 0 PRODUCT080-081 (or exit 1 on missing/invalid/stale)
```

---

## 2. Shared TypeScript Contracts & Deterministic Rules

### 2.1 `SB-*` & Active `LC-*` Compiler Contract (`gherkin-compiler.ts`)
```typescript
export type CompiledFeatureLanguage = 'en' | 'es';

export interface SneakPathPair {
  state: string;
  trigger: string;
}

export interface CompiledFeatureOutput {
  id: string;
  sourceKind: 'structured-behaviour' | 'domain-lifecycle';
  language: CompiledFeatureLanguage;
  content: string;
  scenarioCount: number;
}
```
- **Language Detection**: Inspects homogeneous `##` headings via `bilingual-sections.ts` (`## Intención`/`## Límites` or `## Propósito`/`## Semántica de Estados` -> `'es'`; otherwise `'en'`). Emits `# language: en` or `# language: es` on line 1.
- **SB Compilation**: Emits `@<SB-ID> @automated @regression` plus validated `@<illustrates>` tags (`^@[A-Za-z0-9_-]+$`), `Feature:`/`Característica:`, `Scenario:`/`Escenario:`, `Given`/`Dado` + `And`/`Y` for `given[]`, `When`/`Cuando` for `when`, `Then`/`Entonces` + `And`/`Y` for `then[]`. Every clause is sanitized via `sanitizeGherkinLine` (rejects/strips `\r`/`\n` and control chars so no synthetic `Scenario:` or `@tag` can be injected).
- **LC Sneak-Path Complement**: Only `status === 'active'` lifecycles emit sneak-path features.
  - `nonTerminalStates = states.filter(s => s.terminal !== true).map(s => s.id)` (sorted via `compareCodePoints`).
  - `distinctTriggers = unique(transitions.map(t => t.trigger))` (sorted via `compareCodePoints`).
  - `declared = Set(transitions.flatMap(t => t.from.map(f => `${f}\u0000${t.trigger}`)))`.
  - `sneakPaths = sorted [(state, trigger) in nonTerminalStates × distinctTriggers | !declared.has(pair)]`.
  - If `sneakPaths.length === 0`, emit nothing (no empty `Scenario Outline`).
  - Otherwise emit `@<LC-ID> @invalid @sneak-path` `Scenario Outline` (`Esquema del escenario`) with `| state | trigger |` rows escaped via `escapeGherkinTableCell` (`\` -> `\\`, `|` -> `\|`).
- **Path Confinement (`assertConfinedOutputPath`)**: Rejects `..`, absolute/drive prefixes in IDs, `.git/` segments, and any symlink along the target or existing ancestor chain via `fs.lstatSync`.

### 2.2 Strict `AISDLC005` Polyglot Step Verifier Contract (`gherkin-step-verifier.ts`)
```typescript
export type StepBindingDefectKind = 'undefined' | 'ambiguous' | 'pending';

export interface StepBindingDiagnostic {
  code: 'AISDLC005';
  severity: 'error';
  file: string; // repoRoot-relative POSIX path
  step: string;
  language: 'typescript' | 'python' | 'go' | 'rust' | 'csharp';
  classification: StepBindingDefectKind;
  message: string;
}
```
- **Polyglot Parsers**: Extracts step patterns and handler bodies from:
  - `ts`: `registry.(given|when|then|register)(...)` & `STEP_SPECS` arrays & `@cucumber/cucumber` `Given/When/Then(...)`
  - `py`: `@given(...)` / `@when(...)` / `@then(...)` + function body
  - `go`: `ctx.Step(...)` + handler closure
  - `rs`: `#[given(...)]` / `#[when(...)]` / `#[then(...)]` + `fn` body
  - `cs`: `[Given(...)]` / `[When(...)]` / `[Then(...)]` + method body
- **ReDoS Guard (`isSafeStepRegex`)**: Rejects patterns $> 512$ chars, step texts $> 2048$ chars, nested quantifiers (`([+*]|\{\d+,\d*\})[^)]*[+*]`), overlapping alternation quantifiers, and backreferences (`\\[1-9]`) fail-closed before calling `new RegExp`.
- **Pending Markers**: `RED: Step not implemented`, `Step not implemented`, `TODO`, `pending`, `NotImplementedError`, `todo!()`, `unimplemented!()`, `NotImplementedException`, `PendingStepException`, `godog.ErrPending`.
- **Ratchet Boundary**: Non-ratcheted features (including all `SB-*`, `LC-*`, `*-083-*`, `*-084-*`, and any new feature) fail closed on every `AISDLC005` diagnostic. Frozen legacy IDs in `pdac-v5-ratchet.json` (`LEGACY_PDAC_V5_COMPILED_IDS`) remain exempt only while listed in the shrink-only ratchet.

### 2.3 Verification Evidence Emission & Gate Contract (`bdd-runner.ts` & `validators-citations-evidence.ts`)
```typescript
export interface VerificationEvidenceCitation {
  id: string;
  digest: string; // sha256:<64-lowercase-hex> (RFC 0038 raw-LF)
}

export interface VerificationEvidenceResultEntry {
  'test-id': string;
  level: 'domain' | 'component' | 'integration' | 'end-to-end' | 'manual' | 'exploratory';
  outcome: 'passed' | 'failed' | 'inconclusive';
  citations: VerificationEvidenceCitation[];
}

export interface VerificationEvidenceDocument {
  format: 'pdac-verification-evidence/v1alpha1';
  provider: string;
  'run-id': string;
  revision: string; // 40 or 64 lowercase hex git commit SHA
  results: VerificationEvidenceResultEntry[];
}
```
- **Emission (`bdd-runner.ts`)**: `writeVerificationEvidence` / `appendVerificationEvidenceResults` validates `lstat` no-symlink confinement inside `repoRoot`, resolves `revision` via `execFileSync('git', ['rev-parse', 'HEAD'], { shell: false })` (fallback to 40-char zero SHA only in non-git temp fixtures when explicitly allowed), computes each citation `digest` with `contentDigestFile`, merges entries deterministically by `test-id` sorted via `compareCodePoints`, and writes LF-normalized JSON to `<rootDir>/reports/verification-evidence.json`.
- **Validation (`verifyVerificationEvidenceFile` + `verifyTestingCoverage`)**:
  - Checks `reports/verification-evidence.json` via `lstat` no-symlink confinement + $\le 5$ MiB cap + prototype-pollution key check (`__proto__`, `constructor`, `prototype`).
  - Missing file -> blocking `AISDLC006`.
  - Invalid JSON or `verification-evidence.schema.json` error -> blocking `PRODUCT080` (RFC 6901 JSON Pointer, zero raw scalar echo).
  - Duplicate `results[].test-id` or disallowed target kind in `results[].citations[].id` -> blocking `PRODUCT081`.
  - Unresolvable citation `id`, mismatched live `contentDigestFile` raw-LF SHA-256 digest (`stale`), or `outcome !== 'passed'` -> blocking `AISDLC006`.

### 2.4 Root BDD Suite & CI Strategy (`FR-084-04`, `SEC-REQ-084-03`)
- **Current Repository Audit Findings**:
  - Root `tests/steps/` currently holds `167` `.steps.ts` files (`131` pre-v5 auto-generated RED stubs) and `0` `.spec.ts` Vitest entrypoints; `vitest.config.ts` does not include `tests/steps/**/*.spec.ts`; root `package.json` `"test:bdd"` only runs `vitest run examples/sentinel-core/tests/steps`.
- **Target State**:
  1. `vitest.config.ts` adds `'tests/steps/**/*.spec.ts'` to `test.include`.
  2. Executable root BDD spec(s) under `tests/steps/` (e.g., `tests/steps/chg-084-gherkin-sb-lc-compiler.steps.spec.ts`) execute the compiled `SB-084-*` / `LC-084-*` `.feature` files against real `@aisdlc/core` APIs via `executeBddFeature` and emit fresh root `reports/verification-evidence.json` citing `SB-084-*` and `FR-084-*`.
  3. `examples/sentinel-core/tests/steps/telemetry.steps.spec.ts` also emits `examples/sentinel-core/reports/verification-evidence.json` scoped strictly to `examples/sentinel-core` so running `examples/sentinel-core` never overwrites or corrupts root `reports/verification-evidence.json`.
  4. Root `package.json` updates `"test:bdd": "vitest run tests/steps && vitest run examples/sentinel-core/tests/steps"` (fail-fast `&&`, zero `|| true`).
  5. `.github/workflows/ci.yml` executes `pnpm run test:bdd` strictly before `node packages/cli/bin/aisdlc.js verify all` without `continue-on-error: true`.

---

## 3. Security, Privacy & License Compliance
- **Security (`SEC-REQ-084-01..03`)**: Gherkin line/table escaping, `lstat` no-symlink confinement, ReDoS-safe step regex validation, bounded prototype-safe JSON parsing, raw-LF SHA-256 freshness, `shell: false` argument-array subprocess execution, and fail-fast CI gate ordering.
- **Privacy (`PRIV-REQ-084-01`)**: Closed-schema `reports/verification-evidence.json`, `repoRoot`-relative POSIX paths across all diagnostics and `.feature` headers, zero raw scalar echoing on schema failures, and zero OS usernames, Git emails, or `process.env` dumps.
- **Licenses (`license-policy.yaml`)**: Zero new third-party dependencies.
