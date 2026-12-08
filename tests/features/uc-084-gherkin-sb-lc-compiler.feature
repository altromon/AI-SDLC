# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/uc-084-gherkin-sb-lc-compiler.md
# ID Requerimiento: UC-084-GHERKIN-SB-LC-COMPILER
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
