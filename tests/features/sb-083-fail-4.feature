# language: en
# Source: specs/product/sb-083-fail-4.md
@SB-083-FAIL-4 @automated @regression @UC-083-PDAC-V03-CORE
Feature: Reject Ratchet Expansion or Re-Introduction of Pruned Legacy ID
  Scenario: Reject Ratchet Expansion or Re-Introduction of Pruned Legacy ID
    Given a pdac-v5-ratchet.json file containing an ID absent from the compiled ReadonlySet or Git base
    When evaluatePdacV5Ratchet evaluates the ratchet
    Then a ratchet violation is emitted and verify:all exits with 1
