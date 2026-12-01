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
  I want deterministic AISDLC002, AISDLC003, AISDLC004, and AISDLC008 policy enforcement without regex keyword heuristics
  So that lifecycles cannot deadlock, failure conditions trace 1:1 to preconditions or business rules, and prose cannot masquerade as BDD coverage

  @nominal
  Scenario: Complete LC-*, UC-*, SB-*, FR-*, SEC-REQ-*, and PRIV-REQ-* graph passes AISDLC002-004 and AISDLC008 with zero keyword heuristics
    Given a Domain Lifecycle "LC-*" declaring 1 initial state, 1 intermediate state, "[VALIDATED -> NOMINAL]", and "[REJECTED -> FAIL]" with paths to terminals
    And a Use Case "UC-*" declaring "[PRE-1]" and "[FAIL-1 -> PRE-1]" covered 1:1 by "SB-*" scenarios
    And "FR-*", "QR-*", "SEC-REQ-*", and "PRIV-REQ-*" reference those "SB-*" artifacts via "verification[].scenario-ref"
    When the AI-SDLC policy verifier and "verifyTestingCoverage" execute
    Then 0 "AISDLC002", "AISDLC003", "AISDLC004", or "AISDLC008" errors are reported
    And "testing-coverage.ts" contains zero "*_KEYWORDS" regular-expression heuristics

  @boundary
  Scenario Outline: Policy validators pinpoint specific topological, failure-mapping, and scenario-ref boundary violations
    Given an unratcheted model fixture with "<policy_violation>"
    When the AI-SDLC policy verifier evaluates the fixture
    Then diagnostic error "<expected_aisdlc_code>" is reported

    Examples:
      | policy_violation                                                                     | expected_aisdlc_code |
      | LC with initial and 2 terminals "[OK -> NOMINAL]" / "[ERR -> FAIL]" but 0 intermediates | AISDLC002         |
      | LC with 2 terminals both annotated "[DONE -> NOMINAL]" and 0 "[... -> FAIL]" tags    | AISDLC002            |
      | LC intermediate two-state cycle A <-> B with no transition exiting to a terminal     | AISDLC003            |
      | UC "[FAIL-1 -> BR-999]" referencing a BR-* absent from UC "governed-by"              | AISDLC004            |
      | unratcheted SEC-REQ-* using inline prose "verification[].scenario" instead of SB ref | AISDLC008            |

  @invalid
  Scenario: Scenario names containing words like "happy", "edge", or "error" no longer satisfy variant checks without explicit tags or SB coverage
    Given a test feature whose scenario headers contain "happy", "limit", and "error" prose without explicit tags or "SB-*" references
    When "verifyTestingCoverage" audits variant and requirement coverage
    Then prose keyword matching does not classify or pass untagged scenarios
