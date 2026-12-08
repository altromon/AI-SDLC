# language: en
# Source: specs/product/sb-084-fail-4-root-bdd-missing-evidence.md
@SB-084-FAIL-4-ROOT-BDD-MISSING-EVIDENCE @automated @regression @UC-084-GHERKIN-SB-LC-COMPILER
Feature: Block Missing Verification Evidence or Disconnected Root BDD Suite in CI
  Scenario: Block Missing Verification Evidence or Disconnected Root BDD Suite in CI
    Given a repository where reports/verification-evidence.json is absent or root tests/steps are omitted from test:bdd
    When aisdlc verify testing or the CI BDD step executes
    Then evidence transitions to STALE-OR-INVALID with AISDLC006 missing-evidence diagnostic
    And the CI verification gate exits with status 1
