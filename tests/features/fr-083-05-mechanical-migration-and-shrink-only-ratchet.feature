# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET.md
# ID Requerimiento: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET @automated @regression
Feature: Mechanical Repository Artifact Migration and Shrink-Only v5 Ratchet Gate
  As a Product Owner or Tech Lead governing the v5 transition
  I want mechanical migration of all 150 legacy artifacts paired with global PDaC blocking and a shrink-only ratchet
  So that "verify:all" is strictly green on "feat/v5-pdac-deterministic-validation" from Ola 0 while preventing any new unformalized specs

  @nominal
  Scenario: Mechanical migration aligns 150 existing artifacts and UC-083 validates natively outside pdac-v5-ratchet.json
    Given the repository contains 150 pre-existing v4 product, security, and privacy artifacts plus the CHG-083 specifications
    When "aisdlc migrate" and "aisdlc pdac recite" execute in Step 5 followed by "aisdlc verify all"
    Then all 150 migrated artifacts and "UC-083" pass "PRODUCT*" and "AISDLC001" through "AISDLC003" with 0 errors
    And all 23 "SEC-REQ-*" and 2 "PRIV-REQ-*" artifacts report 0 PDaC errors
    And "UC-083", "TERM-083-*", "LC-083-*", "SB-083-*", "BR-083-*", and "FR-083-*" pass "AISDLC004" and "AISDLC008" with 0 entries in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Shrink-only pdac-v5-ratchet.json enforces monotonic reduction across waves
    Given "pdac-v5-ratchet.json" initially records 49 legacy "UC-*" IDs and 82 legacy requirement IDs
    When "<ratchet_mutation>" occurs in a subsequent commit
    Then "aisdlc verify pdac" returns "<gate_outcome>"

    Examples:
      | ratchet_mutation                                                       | gate_outcome |
      | 1 legacy UC-* is formalized with LC-* and SB-* and removed from ratchet | PASS         |
      | pdac-v5-ratchet.json reaches 0 UC-* and 0 requirement entries           | PASS         |
      | a newly created UC-084-* ID is appended to pdac-v5-ratchet.json         | FAIL         |
      | a previously removed legacy UC-* ID is re-added to pdac-v5-ratchet.json | FAIL         |

  @invalid
  Scenario: New or modified artifact outside pdac-v5-ratchet.json lacking [PRE-k]/[FAIL-j] or scenario-ref blocks verify:all immediately
    Given a newly authored "UC-*" or "FR-*" artifact not present in the frozen legacy ratchet snapshot
    And the artifact omits "[FAIL-j -> PRE-k | BR-*]" or uses inline prose instead of "verification[].scenario-ref"
    When "aisdlc verify all" runs
    Then verification fails immediately with "AISDLC004" or "AISDLC008" and exit code "1"
