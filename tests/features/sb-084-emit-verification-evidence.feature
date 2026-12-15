# language: en
# Source: specs/product/sb-084-emit-verification-evidence.md
@SB-084-EMIT-VERIFICATION-EVIDENCE @automated @regression @UC-084-GHERKIN-SB-LC-COMPILER @BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
Feature: BDD Runner Emits Fresh PDaC Verification Evidence JSON
  Scenario: BDD Runner Emits Fresh PDaC Verification Evidence JSON
    Given compiled feature files and implemented root and example step definitions exist
    When the BDD suite executes via pnpm run test:bdd
    Then bdd-runner writes reports/verification-evidence.json conforming to pdac-verification-evidence/v1alpha1
    And every result entry includes raw-LF SHA-256 citations for the verified product artifacts
