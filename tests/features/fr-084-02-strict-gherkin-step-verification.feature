# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/fr-084-02-strict-gherkin-step-verification.md
# ID Requerimiento: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION @automated @regression
Feature: Strict Gherkin Step Verification Blocking Undefined, Ambiguous, and Pending Steps (AISDLC005)
  As a framework maintainer
  I want aisdlc verify gherkin to block undefined, ambiguous, and pending steps with AISDLC005 across TS, Python, Go, Rust, and C#
  So that unimplemented or conflicting BDD step definitions can never pass CI

  @nominal
  Scenario: Fully implemented unambiguous step definitions pass verify gherkin with zero AISDLC005 errors
    Given every step in every compiled ".feature" file matches exactly one implemented step definition
    When "aisdlc verify gherkin" executes
    Then zero "AISDLC005" diagnostics are reported
    And the command exits with status "0"

  @boundary
  Scenario Outline: Polyglot step verifier detects undefined, ambiguous, and pending steps in all 5 supported languages
    Given a "<language>" step suite containing a "<defect_kind>" step binding
    When "aisdlc verify gherkin" evaluates the workspace
    Then diagnostic "AISDLC005" is emitted with classification "<defect_kind>"
    And the command exits with status "1"

    Examples:
      | language   | defect_kind |
      | typescript | undefined   |
      | python     | pending     |
      | go         | ambiguous   |
      | rust       | pending     |
      | csharp     | undefined   |

  @invalid
  Scenario: Pending auto-scaffolded step stub blocks verify gherkin
    Given a newly scaffolded step definition containing a pending or not-implemented marker
    When "aisdlc verify gherkin" runs
    Then diagnostic "AISDLC005" blocks the gate with exit status "1"
