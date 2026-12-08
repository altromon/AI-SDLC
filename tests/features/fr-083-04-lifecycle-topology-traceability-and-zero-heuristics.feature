# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS.md
# ID Requerimiento: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS @automated @regression
Feature: Domain Lifecycle Liveness Topology, Precondition-Failure Coverage, and Heuristic Removal
  As a quality or architecture auditor
  I want deterministic AISDLC002, AISDLC003, AISDLC004, and AISDLC008 policy enforcement without regex heuristics or untagged fallbacks
  So that lifecycles enforce single-polarity liveness, SB-* markers cover nominal/failure paths 1:1, and untagged scenarios cannot bypass BDD gates

  @nominal
  Scenario: Complete LC-*, UC-*, SB-*, FR-*, SEC-REQ-*, and PRIV-REQ-* graph passes AISDLC002-004 and AISDLC008 with deterministic COVERS markers
    Given a Domain Lifecycle "LC-*" declaring 1 initial state, 1 intermediate state, and single-polarity "[VALIDATED -> NOMINAL]" plus "[REJECTED -> FAIL]" terminals
    And a Use Case "UC-*" declaring "[PRE-1]" and "[FAIL-1 -> PRE-1]" covered 1:1 by "SB-*" artifacts declaring "[COVERS: NOMINAL]" and "[COVERS: FAIL-1]" under "## Intent"
    And "FR-*", "QR-*", "SEC-REQ-*", and "PRIV-REQ-*" reference those "SB-*" artifacts via "verification[].scenario-ref"
    When the AI-SDLC policy verifier and "verifyTestingCoverage" execute
    Then 0 "AISDLC002", "AISDLC003", "AISDLC004", or "AISDLC008" errors are reported
    And "testing-coverage.ts" contains zero "*_KEYWORDS" heuristics and zero untagged nominal/boundary fallbacks

  @boundary
  Scenario Outline: Policy validators pinpoint single-polarity, fenced-comment, COVERS 1:1, and scenario-ref boundary violations
    Given an unratcheted model fixture with "<policy_violation>"
    When the AI-SDLC policy verifier evaluates the fixture
    Then diagnostic error "<expected_aisdlc_code>" is reported

    Examples:
      | policy_violation                                                                     | expected_aisdlc_code |
      | LC with initial and 2 terminals "[OK -> NOMINAL]" / "[ERR -> FAIL]" but 0 intermediates | AISDLC002         |
      | LC terminal state "DONE" annotated with both "[DONE -> NOMINAL]" and "[DONE -> FAIL]" | AISDLC002            |
      | LC polarity tag "[PROCESSING -> NOMINAL]" targeting a non-terminal state             | AISDLC002            |
      | LC intermediate two-state cycle A <-> B with no transition exiting to a terminal     | AISDLC003            |
      | UC "[FAIL-1 -> BR-999]" referencing a BR-* absent from UC "governed-by"              | AISDLC004            |
      | two SB-* files claiming duplicate "[COVERS: FAIL-1]" or "[FAIL-1]" hidden in comment | AISDLC004            |
      | unratcheted SEC-REQ-* using inline prose "verification[].scenario" instead of SB ref | AISDLC008            |

  @invalid
  Scenario: Untagged Scenarios and Scenario Outlines with prose keywords fail variant checks without explicit tags or SB scenario-ref
    Given a test feature with an untagged "Scenario: happy normal flow" and an untagged "Scenario Outline: limit range check"
    When "verifyTestingCoverage" audits variant and requirement coverage
    Then neither keyword matching nor untagged Scenario/Scenario Outline fallbacks mark "@nominal" or "@boundary" as covered
