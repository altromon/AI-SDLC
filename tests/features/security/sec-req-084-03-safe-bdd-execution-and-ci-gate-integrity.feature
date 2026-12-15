# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-084-03-safe-bdd-execution-and-ci-gate-integrity.md
# ID Requerimiento: SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY @security @mitigation @automated @regression
Feature: Shell-Free BDD Subprocess Execution and Non-Bypassable Root BDD CI Gate Ordering
  As a security engineer governing AI-SDLC
  I want BDD runners to avoid shell command interpolation and CI to execute root and example BDD suites strictly before verification gates
  So that crafted paths cannot inject OS commands and failing root BDD tests cannot bypass CI

  @security @mitigation @invalid
  Scenario: Crafted feature path or language token with shell metacharacters cannot execute OS commands
    Given a feature path or language argument containing shell metacharacters such as "; echo pwned" or "$(id)"
    When the BDD runner or polyglot CLI validates and dispatches execution
    Then the argument is rejected fail-closed or passed without shell interpretation
    And no injected shell command is executed

  @security @mitigation @invalid
  Scenario: Failing root tests/steps suite propagates non-zero exit status and blocks CI before merge
    Given a failing assertion in root "tests/steps/" while "examples/sentinel-core" passes
    When "pnpm run test:bdd" executes in local or CI workflow
    Then "pnpm run test:bdd" exits with non-zero status
    And ".github/workflows/ci.yml" fails the job without executing "continue-on-error" bypasses
