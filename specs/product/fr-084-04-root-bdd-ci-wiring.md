---
id: FR-084-04-ROOT-BDD-CI-WIRING
type: functional-requirement
title: Root BDD Suite Wiring in package.json test:bdd and GitHub Actions CI
status: active
derived-from:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
verification:
  - scenario-ref: SB-084-EMIT-VERIFICATION-EVIDENCE
  - scenario-ref: SB-084-FAIL-4-ROOT-BDD-MISSING-EVIDENCE
---


## Requirement

# FR-084-04-ROOT-BDD-CI-WIRING: Root BDD Suite Wiring in package.json test:bdd and GitHub Actions CI

## 1. Normative Specification
1. **Root `package.json` `test:bdd` Script**:
   - The `test:bdd` script in root `package.json` MUST execute BOTH the root repository BDD step suite (`vitest run tests/steps --no-file-parallelism`) AND `examples/sentinel-core` (`vitest run examples/sentinel-core/tests/steps --no-file-parallelism`) sequentially with fail-fast `&&` (replacing the current `examples/sentinel-core`-only command), emitting `reports/verification-evidence.json` deterministically without concurrent-writer races for the root repository.
2. **Root `tests/features/` and `tests/steps/` Execution**:
   - Root `.feature` files under `tests/features/` MUST be wired to executable Vitest/BDD step runners under `tests/steps/` so that running `pnpm run test:bdd` exercises real assertions against `@aisdlc/core` and produces fresh `reports/verification-evidence.json`.
3. **CI Pipeline Integration (`.github/workflows/ci.yml`)**:
   - `.github/workflows/ci.yml` MUST execute `pnpm run test:bdd` prior to `verify:testing` / `verify:all` so that CI verifies live root + example BDD execution and validates the freshly emitted `reports/verification-evidence.json` on every pull request and push.

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-084-04-ROOT-BDD-CI-WIRING @automated @regression
Feature: Root BDD Suite Wiring in package.json test:bdd and GitHub Actions CI
  As a framework maintainer
  I want pnpm run test:bdd and .github/workflows/ci.yml to execute both root tests/steps and examples/sentinel-core
  So that root repository BDD specifications are continuously verified in CI

  @nominal
  Scenario: pnpm run test:bdd executes root tests/steps and examples/sentinel-core and CI invokes it before verification gates
    Given root "package.json" configures "test:bdd" to run both "tests/steps" and "examples/sentinel-core/tests/steps"
    And ".github/workflows/ci.yml" runs "pnpm run test:bdd" before "verify:all"
    When "pnpm run test:bdd" executes
    Then both the root BDD suite and "examples/sentinel-core" BDD suite execute and pass
    And fresh "reports/verification-evidence.json" is emitted for subsequent "verify:testing" validation

  @boundary
  Scenario Outline: BDD execution scope covers both root and example suites deterministically
    Given a BDD test target "<suite_scope>"
    When "pnpm run test:bdd" runs
    Then "<expected_execution>" is confirmed

    Examples:
      | suite_scope           | expected_execution                                            |
      | root tests/steps      | root tests/features/ scenarios run and emit root evidence     |
      | examples/sentinel-core| sentinel-core scenarios run without breaking root evidence    |

  @invalid
  Scenario: Failing root BDD step causes pnpm run test:bdd and CI to fail
    Given a failing assertion in a root "tests/steps/" specification
    When "pnpm run test:bdd" runs in local or CI environment
    Then the command exits with non-zero status and blocks CI merge
```

## Rationale

Previously `package.json` only executed `examples/sentinel-core/tests/steps`, leaving root `tests/features/` and `tests/steps/` unexecuted in CI. Wiring both suites into `test:bdd` and `.github/workflows/ci.yml` guarantees continuous end-to-end verification of the framework's own specifications.
