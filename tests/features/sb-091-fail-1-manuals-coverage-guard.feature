# language: en
# Source: specs/product/sb-091-fail-1-manuals-coverage-guard.md
@SB-091-FAIL-1-MANUALS-COVERAGE-GUARD @automated @regression @UC-091-OPERATIONAL-MANUALS-AND-SITE
Feature: Detect Incomplete Manual Coverage, Missing Diagnostic Codes, or Unintended Version Bump Beyond 6.0.0
  Scenario: Detect Incomplete Manual Coverage, Missing Diagnostic Codes, or Unintended Version Bump Beyond 6.0.0
    Given an operational manuals directory missing manuals/man-user-aisdlc.md or manuals/man-prod-aisdlc.md, omitting an active JRN-*, UC-*, CMP-*, or PRODUCT/AISDLC diagnostic code, or a manifest bumped beyond 6.0.0
    When manual coverage verification and release-version checks execute against the repository
    Then verifyManuals reports missing or uncovered JRN-*, UC-*, or CMP-* identifiers and fails 100% Operational Manuals coverage
    And the dashboard Operational Manuals tab reflects the coverage gap rather than reporting 100%
    And version consistency verification flags any manifest drift away from 6.0.0
