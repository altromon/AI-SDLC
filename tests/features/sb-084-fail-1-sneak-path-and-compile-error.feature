# language: en
# Source: specs/product/sb-084-fail-1-sneak-path-and-compile-error.md
@SB-084-FAIL-1-SNEAK-PATH-AND-COMPILE-ERROR @automated @regression @UC-084-GHERKIN-SB-LC-COMPILER
Feature: Reject Out-of-Sync or Incomplete SB/LC Compiled Feature Files
  Scenario: Reject Out-of-Sync or Incomplete SB/LC Compiled Feature Files
    Given a compiled .feature file missing a computed LC-* sneak-path row or manually drifted from its source SB-* artifact
    When aisdlc verify gherkin validates synchronization against the SB/LC compiler output
    Then verification detects the deterministic byte mismatch and exits with status 1
