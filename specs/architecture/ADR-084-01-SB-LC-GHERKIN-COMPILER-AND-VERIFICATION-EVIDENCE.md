---
id: ADR-084-01-SB-LC-GHERKIN-COMPILER-AND-VERIFICATION-EVIDENCE
type: architecture-decision-record
title: Deterministic SB and LC Sneak-Path Gherkin Compiler, Strict AISDLC005 Polyglot Step Gate, Verification Evidence, and Root BDD CI Wiring
status: proposed
version: 0.1.0
schema-version: '1.0'
deciders:
  - agent-system-architect
  - ACT-TECH-LEAD
decision-date: '2026-12-08'
affects-components:
  - CMP-CORE
  - CMP-CLI
  - CMP-083-PDAC-V03-ENGINE
supersedes: null
superseded-by: null
---

<!--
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
-->

# ADR-084-01: Deterministic SB and LC Sneak-Path Gherkin Compiler, Strict AISDLC005 Polyglot Step Gate, Verification Evidence, and Root BDD CI Wiring

## 1. Context and Problem Statement
Following `CHG-083` (PDaC v0.3 Deterministic Core), four structural gaps remain between PDaC product specifications and executable BDD verification:
1. `packages/core/src/verifiers/gherkin.ts` only copies raw fenced ```` ```gherkin ```` blocks from Markdown files and does not compile PDaC `SB-*` (`structured-behaviour`) artifacts or active `LC-*` (`domain-lifecycle`) sneak-path complements into deterministic `# language: en|es` `.feature` files.
2. `aisdlc verify gherkin` currently checks only whether a non-empty step file exists (`fs.statSync(stepPath).size > 0`), allowing `undefined`, `ambiguous`, and auto-scaffolded `pending` (`RED: Step not implemented`) step stubs to pass Quality Gates silently across TypeScript, Python, Go, Rust, and C#.
3. `packages/core/src/verifiers/bdd-runner.ts` only emits legacy `cucumber-report.json` and does not emit `reports/verification-evidence.json` conforming to `schemas/product/verification-evidence.schema.json` (`pdac-verification-evidence/v1alpha1`), while `aisdlc verify testing` does not block on missing, schema-invalid (`PRODUCT080`–`PRODUCT081`), failing/inconclusive, or stale-digest (`AISDLC006`) verification evidence.
4. Root `package.json` `test:bdd` executes only `examples/sentinel-core/tests/steps` and `vitest.config.ts` omits `tests/steps/**/*.spec.ts`, leaving root `tests/features/` and `tests/steps/` disconnected from `pnpm run test:bdd` and `.github/workflows/ci.yml`.

## 2. Evaluated Architectural Options
- **Option 1: Invoke external Cucumber/Gherkin CLI binaries for compilation and step checking across all 5 languages**: Rejected. Requires installing five external language runtimes in CI, introduces non-deterministic output formatting across platforms, and expands subprocess attack surface (`CWE-78`).
- **Option 2: Enforce strict `AISDLC005` immediately on all 131 legacy pre-v5 auto-generated stub files without ratchet alignment**: Rejected. Forces synthetic no-op step bodies for 131 legacy pre-`CHG-083` specs, defeating the goal of genuine executable BDD assertions while legacy specs are migrated incrementally under `pdac-v5-ratchet.json`.
- **Option 3 (Selected): Pure in-process deterministic `SB-*`/`LC-*` Gherkin compiler + ReDoS-safe 5-language `AISDLC005` step verifier (strict on all non-ratcheted features, shrink-only ratchet for frozen legacy IDs) + `pdac-verification-evidence/v1alpha1` emission in `bdd-runner.ts` validated by `verify testing` (`AISDLC006`, `PRODUCT080`–`PRODUCT081`) + dual root + example `test:bdd` CI wiring**.

## 3. Decision
We adopt **Option 3** across `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, and `CMP-CLI` with zero new third-party dependencies:
1. **Deterministic `SB-*` & Active `LC-*` Sneak-Path Compiler (`gherkin-compiler.ts`, `gherkin.ts`, `gherkin-scaffold.ts`, `polyglot-registry.ts`)**:
   - Compile every `SB-*` artifact directly from `given[]` (optional; omit `Given`/`Dado` when absent/empty), `when`, `then[]`, `illustrates[]`, `covers-transition`, and homogeneous `en`/`es` `##` headings, emitting `# language: en` or `# language: es` with canonical LF bytes and Unicode code-point sorting.
   - For every `active` `LC-*` artifact (`LC-083-PDAC-LIFECYCLE`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, etc.), compute `sneakPaths = (nonTerminalStates × distinctTriggers) \ declaredTransitions` and emit a `@<LC-ID> @invalid @sneak-path` `Scenario Outline` (`Esquema del escenario`) with a canonically sorted `Examples` (`Ejemplos`) table (omitting output when the complement is empty).
   - Preserve legacy fenced ```` ```gherkin ```` extraction for non-`SB`/`LC` specs while enforcing Gherkin newline/Unicode line-separator (`\u2028`, `\u2029`, `\u0085`) stripping and pipe/backslash escaping (`escapeGherkinTableCell` paired with escape-aware `parseTableRowCells` in `bdd-runner.ts`), strict tag regex (`^@[A-Za-z0-9_-]+$`), `lstat` no-symlink output path confinement (`SEC-REQ-084-01`), removal/narrowing of blanket fail-open `catch {}` blocks in `gherkin.ts`, and host-path/PII-free headers (`PRIV-REQ-084-01`).
   - Align all 5 polyglot scaffolding targets (`typescript`, `python`, `go`, `rust`, `csharp`, accepting both short and canonical aliases) to generate valid parameterized step signatures for `<state>` / `<trigger>` placeholders without duplicates.
2. **Strict ReDoS-Safe `AISDLC005` Step Verification (`gherkin-step-verifier.ts`, `gherkin.ts`)**:
   - Enforce a **1:1 paired step-file lookup contract**: each feature `tests/features/<sub?>/<stem>.feature` binds strictly to its paired step file `tests/steps/<stem>.steps.ts` (exporting `registerSteps(registry)`, imported by Vitest `tests/steps/*.spec.ts` runners) or its polyglot equivalent (`<stem>_steps.py`, `<stem>_test.go`, `<stem>_steps.rs`, `<Stem>Steps.cs`), eliminating cross-feature ambiguity.
   - Expand `Scenario Outline` rows and parse step definitions for `typescript`, `python`, `go`, `rust`, and `csharp`, validating every regex via a **linear single-pass parenthesis-stack scanner** (zero new deps) that fail-closed rejects nested group quantifiers at any depth, unbounded or large `{m,n}` (`n > 32` or omitted upper bound on a group), backreferences, lookarounds, and `> 2` adjacent overlapping unbounded quantifiers, emitting an explicit blocking `AISDLC005` error (never silently skipping).
   - Classify empty/comment-only/no-op bodies (`() => {}`, `async () => {}`, Python `pass`/`...`, Go `{ return nil }`, Rust `{}`, C# `{}`) and language-aware pending markers (never bare substring `pending`, avoiding false positives on domain state `'PENDING'`) as `AISDLC005 (pending)`.
   - Enforce `AISDLC005` fail-closed (exit `1`) on **all compiled `SB-*` and active `LC-*` features** (`SB-083-*`, `LC-083-PDAC-LIFECYCLE`, `SB-084-*`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, and all future `SB-*`/`LC-*`) AND **all non-ratcheted `*-084-*`+ features**; freeze only pre-v5 `LEGACY_PDAC_V5_COMPILED_IDS` and the 11 pre-CHG-084 fenced-block `*-083-*` IDs in a shrink-only legacy set (`LEGACY_PRE_084_FENCED_STEP_IDS`).
3. **Tamper-Evident `pdac-verification-evidence/v1alpha1` Emission & Gate (`bdd-runner.ts`, `validators-citations-evidence.ts`, `testing-coverage.ts`, `verify.ts`)**:
   - `bdd-runner.ts` writes `reports/verification-evidence.json` using **deterministic single-writer atomic replacement** (truncating/clearing stale evidence at suite start or writing a temp file + atomic `fs.renameSync` under `--no-file-parallelism`), strictly confined inside `repoRoot` via `lstat` no-symlink checks, using `execFileSync('git', ['rev-parse', 'HEAD'], { shell: false })`, `contentDigestBytes` raw-LF SHA-256 digests, and closed-schema fields with zero PII/host paths.
   - `aisdlc verify testing` validates `reports/verification-evidence.json` fail-closed: missing file, `evidence.revision !== currentHeadSha` (inside Git repos), missing active `SB-*` completeness coverage, stale digest, or non-`passed` outcome -> `AISDLC006`; malformed JSON or closed-schema violation (with RFC 6901 JSON Pointer, zero raw scalar echo) -> `PRODUCT080`; duplicate `results[].test-id` or disallowed target kind in `results[].citations[].id` (outside `EVIDENCE_ALLOWED_TARGET_KINDS`) -> `PRODUCT081`.
4. **Root + Example BDD CI Wiring (`vitest.config.ts`, `package.json`, `.github/workflows/ci.yml`, `tests/steps/`)**:
   - Include `tests/steps/**/*.spec.ts` in `vitest.config.ts`, author executable root BDD step runners covering all compiled `SB-083-*`, `LC-083-PDAC-LIFECYCLE`, `SB-084-*`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, and `*-084-*` features that emit fresh `reports/verification-evidence.json`, chain `"test:bdd": "vitest run tests/steps --no-file-parallelism && vitest run examples/sentinel-core/tests/steps --no-file-parallelism"` with fail-fast `&&`, and enforce `pnpm run test:bdd` strictly before `verify all` in `.github/workflows/ci.yml` without `continue-on-error`.

## 4. Consequences
- **Positive**: Eliminates manual Gherkin drift for `SB-*`/`LC-*` models, closes the pending-step loophole across all 5 polyglot languages (`AISDLC005`), binds `verify testing` to cryptographically fresh `pdac-verification-evidence/v1alpha1` records (`AISDLC006`, `PRODUCT080`–`PRODUCT081`), and executes root BDD suites on every CI run with zero new third-party dependencies.
- **Trade-offs**: Root `pnpm run test:bdd` must run before `aisdlc verify testing` / `aisdlc verify all` so `reports/verification-evidence.json` is fresh for the current specification bytes; frozen pre-`CHG-083` legacy stubs remain tracked in `pdac-v5-ratchet.json` until migrated.
