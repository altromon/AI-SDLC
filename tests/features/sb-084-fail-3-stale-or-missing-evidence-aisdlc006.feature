# language: en
# Source: specs/product/sb-084-fail-3-stale-or-missing-evidence-aisdlc006.md
@SB-084-FAIL-3-STALE-OR-MISSING-EVIDENCE-AISDLC006 @automated @regression @UC-084-GHERKIN-SB-LC-COMPILER @BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
Feature: Block Stale Digest or Malformed Verification Evidence in Verify Testing
  Scenario: Block Stale Digest or Malformed Verification Evidence in Verify Testing
    Given an emitted reports/verification-evidence.json whose cited artifact digest is stale or whose payload violates verification-evidence.schema.json
    When aisdlc verify testing validates verification evidence
    Then evidence transitions to STALE-OR-INVALID with AISDLC006 or PRODUCT080-PRODUCT081 diagnostics
    And verification exits with status 1
