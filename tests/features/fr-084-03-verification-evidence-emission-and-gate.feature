# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/fr-084-03-verification-evidence-emission-and-gate.md
# ID Requerimiento: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE @automated @regression
Feature: Verification Evidence Emission in bdd-runner and Freshness Gate in verify testing (AISDLC006, PRODUCT080-081)
  As a framework maintainer
  I want bdd-runner.ts to emit reports/verification-evidence.json (pdac-verification-evidence/v1alpha1) and verify testing to block missing, invalid, or stale evidence
  So that CI proves BDD tests ran against the exact current revision of every cited specification

  @nominal
  Scenario: bdd-runner emits valid verification-evidence.json and verify testing passes with zero diagnostics
    Given BDD scenarios execute via "bdd-runner.ts" against current product specifications
    When "reports/verification-evidence.json" is written and "aisdlc verify testing" runs
    Then the evidence file conforms to "pdac-verification-evidence/v1alpha1"
    And all citation digests match current raw-LF SHA-256 artifact digests with zero "AISDLC006" or "PRODUCT080"-"PRODUCT081" errors

  @boundary
  Scenario Outline: verify testing enforces AISDLC006 and PRODUCT080-081 across evidence boundary defects
    Given "reports/verification-evidence.json" has condition "<evidence_condition>"
    When "aisdlc verify testing" evaluates verification evidence
    Then blocking diagnostic "<expected_code>" is emitted with exit status "1"

    Examples:
      | evidence_condition                                        | expected_code |
      | evidence file missing from reports/                       | AISDLC006     |
      | cited artifact modified after evidence emission (stale)   | AISDLC006     |
      | invalid format string or missing required schema field    | PRODUCT080    |
      | disallowed target artifact kind in evidence citation      | PRODUCT081    |

  @invalid
  Scenario: Stale digest in verification-evidence.json blocks verify testing
    Given a cited "SB-*" or "FR-*" markdown file was edited after the last BDD run
    When "aisdlc verify testing" runs without re-executing BDD tests
    Then diagnostic "AISDLC006" reports a stale digest and exits with status "1"
