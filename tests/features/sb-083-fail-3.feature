# language: en
# Source: specs/product/sb-083-fail-3.md
@SB-083-FAIL-3 @automated @regression @UC-083-PDAC-V03-CORE
Feature: Reject Mixed Bilingual Headings, Lifecycle Deadlocks, or Missing Scenario-Ref
  Scenario: Reject Mixed Bilingual Headings, Lifecycle Deadlocks, or Missing Scenario-Ref
    Given an unratcheted artifact with mixed EN/ES headings, deadlocked LC state, or missing scenario-ref
    When validateAisdlcPolicies evaluates the workspace
    Then AISDLC001-004 or AISDLC008 diagnostics are emitted with exit code 1
