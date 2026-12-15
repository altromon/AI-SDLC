# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/fr-084-04-root-bdd-ci-wiring.md
# ID Requerimiento: FR-084-04-ROOT-BDD-CI-WIRING
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
