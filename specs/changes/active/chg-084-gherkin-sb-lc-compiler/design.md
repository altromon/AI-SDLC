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
      - "parseTableRowCells"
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
    digest: sha256:6494fa68a3f0f3f96da53ff7f5ccf2eadc494c6bf51b40468eff2b2b35992fc7
  - id: FR-084-01-SB-LC-GHERKIN-COMPILER
    digest: sha256:5ec84f09f898c160a172ddccbb9a958f835214ae2993248d282ba64adf4b67fd
  - id: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
    digest: sha256:9160b13dbdb931e8299a6ea3548ba80a21572f24d880562891a27037a5b2495b
  - id: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
    digest: sha256:949d7d3fb04cecb5e2dddeb1a4c1909f9c85691c9b372a955cdacbe78c84daa0
  - id: FR-084-04-ROOT-BDD-CI-WIRING
    digest: sha256:73d0237c5fdbf68c9a4953119518adb7c180d8589fd465fda6f268f862198f90
  - id: SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
    digest: sha256:778740827db2f138e03a48b87bc9718a769410358d2bdcd41da34d7629122167
  - id: SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
    digest: sha256:d081fc84615aefb21efbdb586a7243bca6d1c1cc9fd4ebf72516a4200fae727e
  - id: SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
    digest: sha256:d19c93257762e5546dbdc0d78f3c4d4c4e7ad144bf8fc31361d7e446cb5d8888
  - id: PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
    digest: sha256:8a37810d4668f764bac9cf9279490db15fc8a9a9aea5e70d72a9adc72d355db9
  - id: CMP-CORE
    digest: sha256:9f51e4fdc641f3272a523277a72418b86166aa63bc89c54b03666caf39a61e53
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:09b7aa049377b0323cb544dc376d6807b19bbdefeeb9e7565e4962787a2a4d35
  - id: CMP-CLI
    digest: sha256:f729554cf4c1ec0e604ac3c9404e1e468d2a0cc89d702be6fb3944e222a56d63
  - id: ADR-084-01-SB-LC-GHERKIN-COMPILER-AND-VERIFICATION-EVIDENCE
    digest: sha256:549ac239a3424457cb8320a7290e70b256edaffa5f80685e5b7a1fdae36d4cb6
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
- **SB Compilation**: Emits `@<SB-ID> @automated @regression` plus validated `@<illustrates>` tags (`^@[A-Za-z0-9_-]+$`), `Feature:`/`Característica:`, `Scenario:`/`Escenario:`, `Given`/`Dado` + `And`/`Y` for `given[]` (when `given` is absent or empty, omit the `Given`/`Dado` clause cleanly without emitting an empty step), `When`/`Cuando` for `when`, `Then`/`Entonces` + `And`/`Y` for `then[]`. Every clause is sanitized via `sanitizeGherkinLine` (strips/rejects `\r`, `\n`, Unicode line separators `\u2028`, `\u2029`, `\u0085`, and control chars so no synthetic `Scenario:` or `@tag` can be injected).
- **LC Sneak-Path Complement**: Only `status === 'active'` lifecycles emit sneak-path features (`LC-083-PDAC-LIFECYCLE`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, etc.; `status: draft` exclusion is verified via dedicated unit/integration test fixtures).
  - `nonTerminalStates = states.filter(s => s.terminal !== true).map(s => s.id)` (sorted via `compareCodePoints`).
  - `distinctTriggers = unique(transitions.map(t => t.trigger))` (sorted via `compareCodePoints`).
  - `declared = Set(transitions.flatMap(t => t.from.map(f => `${f}\u0000${t.trigger}`)))`.
  - `sneakPaths = sorted [(state, trigger) in nonTerminalStates × distinctTriggers | !declared.has(pair)]`.
  - If `sneakPaths.length === 0`, emit nothing (no empty `Scenario Outline`).
  - Otherwise emit `@<LC-ID> @invalid @sneak-path` `Scenario Outline` (`Esquema del escenario`) with `| state | trigger |` rows escaped via `escapeGherkinTableCell` (`\` -> `\\`, `|` -> `\|`). `bdd-runner.ts` pairs this with escape-aware `parseTableRowCells` unescaping `\|`, `\\`, and `\n` so escaped cells round-trip cleanly.
- **Path Confinement (`assertConfinedOutputPath`) & No Fail-Open `catch {}`**: Rejects `..`, absolute/drive prefixes in IDs, `.git/` segments, and any symlink along the target or existing ancestor chain via `fs.lstatSync`. Blanket fail-open `catch {}` blocks in `extractGherkinFeatures` and `checkGherkinInSync` (`packages/core/src/verifiers/gherkin.ts`) MUST be removed/narrowed so confinement errors (`ERR_PATH_TRAVERSAL_DETECTED`, `ERR_SYMLINK_FORBIDDEN`), invalid tags, and malformed `SB-*`/`LC-*` errors ALWAYS record blocking compiler errors and return `success: false` / `inSync: false` (exit `1`).

### 2.2 Strict `AISDLC005` Polyglot Step Verifier Contract (`gherkin-step-verifier.ts`)
```typescript
export type StepBindingDefectKind = 'undefined' | 'ambiguous' | 'pending' | 'unsafe-regex';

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
- **1:1 Paired Step-File Lookup Contract**: Every feature `tests/features/<sub?>/<stem>.feature` binds deterministically 1:1 to its paired step definition file `tests/steps/<stem>.steps.ts` (or polyglot equivalent `<stem>_steps.py`, `<stem>_test.go`, `<stem>_steps.rs`, `<Stem>Steps.cs` per `polyglot-registry.ts`). In TypeScript, each `tests/steps/<stem>.steps.ts` exports `registerSteps(registry)` and is imported by Vitest `tests/steps/*.spec.ts` runner(s). Verifying each feature strictly against its 1:1 paired step file eliminates cross-feature ambiguity while still detecting duplicate/ambiguous patterns within that step file.
- **Polyglot Parsers**: Extracts step patterns and handler bodies from:
  - `ts`: `registry.(given|when|then|register)(...)` & `STEP_SPECS` arrays & `@cucumber/cucumber` `Given/When/Then(...)`
  - `py`: `@given(...)` / `@when(...)` / `@then(...)` + function body
  - `go`: `ctx.Step(...)` + handler closure
  - `rs`: `#[given(...)]` / `#[when(...)]` / `#[then(...)]` + `fn` body
  - `cs`: `[Given(...)]` / `[When(...)]` / `[Then(...)]` + method body
- **ReDoS-Safe Linear Parenthesis-Stack Scanner (`isSafeStepRegex`)**: Replaces regex heuristics with a **linear $O(n)$ single-pass parenthesis-stack scanner** (zero new deps) that enforces pattern length $\le 512$ chars and step text length $\le 2048$ chars, and fail-closed rejects:
  1. any group `(...)` containing any quantifier (`+`, `*`, `{m,n}`) that is itself followed by any quantifier (`+`, `*`, `?`, `{m,n}`) at any nesting depth (e.g., `((a)+)+`, `(a+){2,}`),
  2. any unbounded or large `{m,n}` quantifier (`n > 32` or omitted upper bound on a group),
  3. any backreference (`\1`–`\9`, `\k<`), lookaround (`(?=`, `(?!`, `(?<=`, `(?<!`), or `> 2` adjacent overlapping unbounded quantifiers (`.*`, `.+`, `\s+`, `[...]+`),
  4. every rejected pattern emits an explicit blocking `AISDLC005` diagnostic (`classification: 'unsafe-regex'`) and is never silently skipped.
- **Empty-Body & Language-Aware Pending Detection**:
  - Empty, comment-only, or no-op handler bodies (`() => {}`, `async () => {}`, Python `pass`/`...`, Go `{ return nil }` with no prior statements, Rust `{}`, C# `{}`) are classified as `AISDLC005 (pending)`.
  - Pending markers use language-aware patterns (`throw new Error(...'RED: Step not implemented'...)`, `throw new Error(...'Step not implemented'...)`, `return 'pending'`, `callback(null, 'pending')`, `PendingStepException`, `godog.ErrPending`, `NotImplementedError`, `NotImplementedException`, `todo!()`, `unimplemented!()`, `// TODO` / `# TODO` comments) instead of a bare substring `pending`, so domain literals such as `'PENDING'` in `LC-084` never trigger false positives.
- **Ratchet & Pre-CHG-084 Scope Boundary**:
  - `AISDLC005` fails closed (exit `1`) on **all compiled `SB-*` and active `LC-*` features** (`SB-083-*`, `LC-083-PDAC-LIFECYCLE`, `SB-084-*`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, and every future `SB-*`/`LC-*`) AND **all non-ratcheted `*-084-*`+ features**.
  - Frozen pre-v5 legacy IDs in `LEGACY_PDAC_V5_COMPILED_IDS` and the 11 frozen pre-CHG-084 fenced-block `*-083-*` IDs (`LEGACY_PRE_084_FENCED_STEP_IDS`, shrink-only, never exempting `SB-083-*` or `LC-083-*`) remain exempt from `AISDLC005` until migrated.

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
- **Deterministic Single-Writer Atomic Emission (`bdd-runner.ts`)**: `writeVerificationEvidence` / `appendVerificationEvidenceResults` validates `lstat` no-symlink confinement inside `repoRoot`, resolves `revision` via `execFileSync('git', ['rev-parse', 'HEAD'], { shell: false })` (40-char zero SHA fallback allowed only in non-git temp fixtures), computes each citation `digest` with `contentDigestFile`, merges entries deterministically by `test-id` sorted via `compareCodePoints`, and writes LF-normalized JSON to a temp file inside `<rootDir>/reports/` followed by atomic `fs.renameSync` to `<rootDir>/reports/verification-evidence.json`. Root and example BDD suites run with `--no-file-parallelism` and clear/reset stale `reports/verification-evidence.json` at suite start so concurrent workers cannot corrupt JSON or retain orphaned entries from deleted/skipped tests.
- **Allowed Evidence Target Kinds (`EVIDENCE_ALLOWED_TARGET_KINDS`)**:
  - `validators-citations-evidence.ts` defines `EVIDENCE_ALLOWED_TARGET_KINDS = new Set(['functional-requirement', 'quality-requirement', 'constraint', 'structured-behaviour', 'domain-lifecycle', 'security-requirement', 'privacy-requirement'])` and replaces the legacy `external-test-id`/`target` checks in `checkEvidenceTargetAndTestId` with canonical checks over `results[].test-id` and `results[].citations[].id`.
- **Validation (`verifyVerificationEvidenceFile` + `verifyTestingCoverage`)**:
  - Checks `reports/verification-evidence.json` via `lstat` no-symlink confinement + $\le 5$ MiB cap + prototype-pollution key check (`__proto__`, `constructor`, `prototype`).
  - Missing file -> blocking `AISDLC006`.
  - Invalid JSON or `verification-evidence.schema.json` error -> blocking `PRODUCT080` (RFC 6901 JSON Pointer, zero raw scalar echo).
  - Duplicate `results[].test-id` or disallowed target kind in `results[].citations[].id` -> blocking `PRODUCT081`.
  - `evidence.revision !== currentHeadSha` when running inside a Git repository (`0000...` permitted only in non-Git test fixtures) -> blocking `AISDLC006`.
  - **Completeness Invariant**: every non-ratcheted active `SB-*` in the workspace MUST have at least one `passed` citation in `results[]` (preventing single-entry cherry-picking bypass); missing active `SB-*` coverage -> blocking `AISDLC006`.
  - Unresolvable citation `id`, mismatched live `contentDigestFile` raw-LF SHA-256 digest (`stale`), or `outcome !== 'passed'` -> blocking `AISDLC006`.

### 2.4 Root BDD Suite & CI Strategy (`FR-084-04`, `SEC-REQ-084-03`)
- **Current Repository Audit Findings**:
  - Root `tests/steps/` currently holds `167` `.steps.ts` files (`131` pre-v5 auto-generated RED stubs) and `0` `.spec.ts` Vitest entrypoints; `vitest.config.ts` does not include `tests/steps/**/*.spec.ts`; root `package.json` `"test:bdd"` only runs `vitest run examples/sentinel-core/tests/steps`.
- **Target State**:
  1. `vitest.config.ts` adds `'tests/steps/**/*.spec.ts'` to `test.include`.
  2. Executable 1:1 paired step modules (`tests/steps/<stem>.steps.ts` exporting `registerSteps(registry)`) and Vitest BDD runner(s) (`tests/steps/*.spec.ts`) execute ALL non-ratcheted compiled `SB-*` and active `LC-*` features (`SB-083-*`, `LC-083-PDAC-LIFECYCLE`, `SB-084-*`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`) plus all `*-084-*` features against real `@aisdlc/core` APIs via `executeBddFeature`, guaranteeing `aisdlc verify gherkin` exits `0` with ZERO `AISDLC005` violations and emitting a fresh, atomically written root `reports/verification-evidence.json` citing every active `SB-*` (`SB-083-*`, `SB-084-*`), `LC-*`, and `FR-084-*`.
  3. `examples/sentinel-core/tests/steps/telemetry.steps.spec.ts` clears/writes `examples/sentinel-core/reports/verification-evidence.json` atomically scoped strictly to `examples/sentinel-core` so running `examples/sentinel-core` never overwrites or corrupts root `reports/verification-evidence.json`.
  4. Root `package.json` updates `"test:bdd": "vitest run tests/steps --no-file-parallelism && vitest run examples/sentinel-core/tests/steps --no-file-parallelism"` (fail-fast `&&`, deterministic single-writer, zero `|| true`).
  5. `.github/workflows/ci.yml` executes `pnpm run test:bdd` strictly before `node packages/cli/bin/aisdlc.js verify all` without `continue-on-error: true`.

---

## 3. Security, Privacy & License Compliance
- **Security (`SEC-REQ-084-01..03`)**: Gherkin line/table escaping, `lstat` no-symlink confinement, ReDoS-safe step regex validation, bounded prototype-safe JSON parsing, raw-LF SHA-256 freshness, `shell: false` argument-array subprocess execution, and fail-fast CI gate ordering.
- **Privacy (`PRIV-REQ-084-01`)**: Closed-schema `reports/verification-evidence.json`, `repoRoot`-relative POSIX paths across all diagnostics and `.feature` headers, zero raw scalar echoing on schema failures, and zero OS usernames, Git emails, or `process.env` dumps.
- **Licenses (`license-policy.yaml`)**: Zero new third-party dependencies.
