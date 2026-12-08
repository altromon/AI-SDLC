---
id: UC-084-GHERKIN-SB-LC-COMPILER
type: use-case
title: Compile Deterministic Gherkin from SB and LC Artifacts, Enforce Strict Step Verification, Emit Verification Evidence, and Run Root BDD Suite in CI
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
  - TERM-084-SNEAK-PATH
---


# UC-084-GHERKIN-SB-LC-COMPILER: Compile Deterministic Gherkin from SB and LC Artifacts, Enforce Strict Step Verification, Emit Verification Evidence, and Run Root BDD Suite in CI

## Summary
As an ACT-HUMAN-ENGINEER
I want `aisdlc gherkin extract` to compile byte-identical `.feature` files deterministically from `SB-*` artifacts and active `LC-*` sneak paths across all 5 polyglot scaffolding languages, `aisdlc verify gherkin` to block `undefined`/`ambiguous`/`pending` steps (`AISDLC005`), `bdd-runner.ts` to emit `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`) validated by `verify testing` (`AISDLC006`, `PRODUCT080`–`PRODUCT081`), and `pnpm run test:bdd` plus `.github/workflows/ci.yml` to execute both the root `tests/steps/` suite and `examples/sentinel-core`
To eliminate drift between PDaC product specifications and executable BDD suites while providing cryptographically verifiable test evidence in CI.

## Preconditions
- `[PRE-1]` The workspace contains valid PDaC v0.3 `SB-*` and active `LC-*` artifacts conforming to `schemas/product/structured-behaviour.schema.json` and `schemas/product/domain-lifecycle.schema.json`.
- `[PRE-2]` Polyglot step definition targets are registered in `polyglot-registry.ts` and `gherkin-scaffold.ts` for TypeScript, Python, Go, Rust, and C#.
- `[PRE-3]` Executable `.feature` files under `tests/features/` have corresponding step definitions under `tests/steps/` and `bdd-runner.ts` can write `reports/verification-evidence.json`.
- `[PRE-4]` Root `package.json` and `.github/workflows/ci.yml` are configured to run BDD suites for both the root repository and `examples/sentinel-core`.

## Main Flow
1. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` runs `aisdlc gherkin extract` (and optional scaffold commands).
2. `@aisdlc/core` (`gherkin.ts`, `gherkin-scaffold.ts`, `gherkin-auto-scaffold.ts`, `polyglot-registry.ts`) compiles `SB-*` artifacts into deterministic `.feature` files with `# language: en` or `# language: es` headers and generates one `@LC-* @invalid @sneak-path` `Scenario Outline` per active `LC-*` artifact covering the sorted complement `(non-terminal states × triggers) \ transitions`.
3. `ACT-HUMAN-ENGINEER` or CI runs `aisdlc verify gherkin`; `@aisdlc/core` checks every step across all 5 polyglot languages (TypeScript, Python, Go, Rust, C#) and passes only when zero `undefined`, `ambiguous`, or `pending` steps exist (`AISDLC005`).
4. `ACT-HUMAN-ENGINEER` or CI runs `pnpm run test:bdd` (and CI executes it in `.github/workflows/ci.yml`), running both the root `tests/steps/` suite and `examples/sentinel-core/tests/steps`.
5. `bdd-runner.ts` emits `reports/verification-evidence.json` conforming to `pdac-verification-evidence/v1alpha1` with raw-LF SHA-256 citation digests for verified artifacts.
6. `aisdlc verify testing` validates `reports/verification-evidence.json` against `verification-evidence.schema.json` (`PRODUCT080`–`PRODUCT081`) and verifies digest freshness (`AISDLC006`), exiting `0` when all evidence is present, valid, passing, and fresh.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` Invalid or incomplete `SB-*`/`LC-*` inputs or non-deterministic `.feature` drift relative to compiled `SB-*`/`LC-*` output fail compilation or sync verification with exit code `1`.
- `[FAIL-2 -> BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT]` Any `undefined`, `ambiguous`, or `pending` step in any of the 5 polyglot languages (TypeScript, Python, Go, Rust, C#) causes `aisdlc verify gherkin` to emit diagnostic `AISDLC005` and exit `1`.
- `[FAIL-3 -> PRE-3]` Missing, malformed (`PRODUCT080`–`PRODUCT081`), failing/inconclusive, or stale-digest `reports/verification-evidence.json` causes `aisdlc verify testing` to emit `AISDLC006` (and any applicable `PRODUCT080`–`PRODUCT081`) and exit `1`.
- `[FAIL-4 -> PRE-4]` Disconnected or failing root `tests/steps/` execution in `pnpm run test:bdd` or `.github/workflows/ci.yml` fails the BDD CI gate with exit code `1`.

## Non-Functional Constraints
- **Byte-for-Byte Determinism**: Compiling identical `SB-*` and `LC-*` models MUST produce byte-identical LF-normalized `.feature` output across Windows and POSIX platforms.
- **Polyglot Parity**: Step verification (`AISDLC005`) and scaffolding MUST cover all 5 languages (`typescript`, `python`, `go`, `rust`, `csharp`) without language-specific bypasses.
- **Zero-Heuristic Verification**: Evidence freshness (`AISDLC006`) MUST rely exclusively on RFC 0038 raw-LF SHA-256 digests (`contentDigestBytes`), never timestamps or filename heuristics.

## Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@UC-084-GHERKIN-SB-LC-COMPILER @automated @regression
Feature: Deterministic SB and LC Gherkin Compilation, Strict Step Gate, Verification Evidence, and Root BDD CI Wiring
  As a human engineer or AI agent operating AI-SDLC
  I want SB and LC artifacts compiled deterministically into Gherkin with strict AISDLC005 step checks, fresh pdac-verification-evidence/v1alpha1 output, and root plus example BDD execution in CI
  So that product specifications and executable BDD tests stay cryptographically synchronized

  @nominal
  Scenario: SB and LC compilation, polyglot step verification, evidence emission, and root plus example BDD execution succeed end to end
    Given valid PDaC v0.3 "SB-*" and active "LC-*" artifacts exist with matching step definitions
    When "aisdlc gherkin extract", "aisdlc verify gherkin", "pnpm run test:bdd", and "aisdlc verify testing" execute
    Then ".feature" files are compiled byte-identically with "# language: en|es" and "@LC-* @invalid @sneak-path" Scenario Outlines
    And "aisdlc verify gherkin" reports 0 "AISDLC005" errors across all 5 polyglot languages
    And "bdd-runner.ts" emits a fresh "reports/verification-evidence.json" passing "AISDLC006" and "PRODUCT080"-"PRODUCT081"
    And "pnpm run test:bdd" executes both the root "tests/steps" suite and "examples/sentinel-core"

  @boundary
  Scenario Outline: Compiler and verifiers enforce deterministic boundary conditions across languages and evidence states
    Given a workspace state with "<boundary_condition>"
    When "<command>" runs against the repository
    Then the verifier produces "<expected_outcome>"

    Examples:
      | boundary_condition                                                          | command                 | expected_outcome                                                        |
      | active LC with 2 non-terminal states and 3 triggers (2 declared transitions) | aisdlc gherkin extract  | Scenario Outline lists exactly the 4 sorted sneak-path pairs            |
      | Spanish SB artifact with homogeneous es sections                            | aisdlc gherkin extract  | compiled feature begins with "# language: es" and Spanish keywords      |
      | pending step stub in Python, Go, Rust, C#, or TypeScript step file          | aisdlc verify gherkin   | blocks with diagnostic AISDLC005 and exit code 1                        |
      | cited SB artifact modified after verification-evidence.json was emitted     | aisdlc verify testing   | blocks with diagnostic AISDLC006 stale digest and exit code 1           |

  @invalid
  Scenario: Undefined steps or missing/stale verification evidence block the quality gates
    Given a compiled ".feature" containing an undefined step or a stale "reports/verification-evidence.json"
    When "aisdlc verify gherkin" or "aisdlc verify testing" executes
    Then deterministic blocking diagnostics "AISDLC005" or "AISDLC006" are emitted
    And the command exits with non-zero status "1"
```
