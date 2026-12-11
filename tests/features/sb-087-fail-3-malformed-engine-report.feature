# language: en
# Source: specs/product/sb-087-fail-3-malformed-engine-report.md
@SB-087-FAIL-3-MALFORMED-ENGINE-REPORT @automated @regression @UC-087-POLYGLOT-MUTATION-ENGINES @BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
Feature: Fail Closed When a Selected Engine Report Is Missing, Malformed, or Out of Range
  Scenario: Fail Closed When a Selected Engine Report Is Missing, Malformed, or Out of Range
    Given a selected engine whose report path is nonexistent, unreadable, syntactically malformed, structurally unrecognized for that engine, or yields negative counts or a score outside 0 to 100
    When aisdlc verify mutation normalizes the engine report for gate AISDLC007
    Then gate AISDLC007 transitions from REPORT-NORMALIZING to GATE-BLOCKED with a non-zero exit code
    And the AISDLC007 diagnostic names the engine and the offending report path without an unhandled exception
    And no baseline is updated
