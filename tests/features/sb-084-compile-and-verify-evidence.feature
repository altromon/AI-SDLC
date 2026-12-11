# language: en
# Source: specs/product/sb-084-compile-and-verify-evidence.md
@SB-084-COMPILE-AND-VERIFY-EVIDENCE @automated @regression @UC-084-GHERKIN-SB-LC-COMPILER @BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
Feature: Deterministic SB/LC Gherkin Compilation and Fresh Evidence Verification Succeed
  Scenario: Deterministic SB/LC Gherkin Compilation and Fresh Evidence Verification Succeed
    Given valid SB-* and active LC-* artifacts with matching polyglot step definitions
    And an emitted reports/verification-evidence.json with fresh raw-LF SHA-256 citation digests
    When aisdlc gherkin extract, aisdlc verify gherkin, and aisdlc verify testing run
    Then compiled .feature files are byte-identical with
    And verify gherkin reports zero AISDLC005 diagnostics across TypeScript, Python, Go, Rust, and C#
    And verify testing transitions evidence to VERIFIED with zero AISDLC006 or PRODUCT080-PRODUCT081 errors
