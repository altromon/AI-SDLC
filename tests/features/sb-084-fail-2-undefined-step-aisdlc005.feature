# language: en
# Source: specs/product/sb-084-fail-2-undefined-step-aisdlc005.md
@SB-084-FAIL-2-UNDEFINED-STEP-AISDLC005 @automated @regression @UC-084-GHERKIN-SB-LC-COMPILER @BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
Feature: Block Undefined, Ambiguous, or Pending Steps Across All 5 Polyglot Languages
  Scenario: Block Undefined, Ambiguous, or Pending Steps Across All 5 Polyglot Languages
    Given a feature step that is undefined, ambiguous, or marked pending in TypeScript, Python, Go, Rust, or C#
    When aisdlc verify gherkin evaluates step bindings
    Then diagnostic AISDLC005 is emitted identifying the offending step and language
    And verification exits with status 1
