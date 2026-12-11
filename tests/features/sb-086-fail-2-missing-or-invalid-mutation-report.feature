# language: en
# Source: specs/product/sb-086-fail-2-missing-or-invalid-mutation-report.md
@SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT @automated @regression @UC-086-MUTATION-TESTING-GATE-AND-RATCHET @BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
Feature: Block Gate AISDLC007 When Stryker Mutation Report Is Missing or Malformed JSON
  Scenario: Block Gate AISDLC007 When Stryker Mutation Report Is Missing or Malformed JSON
    Given a CLI invocation of aisdlc verify mutation --report <path> pointing to a nonexistent file or malformed JSON payload
    When gate AISDLC007 attempts to load and parse the Stryker mutation report
    Then gate AISDLC007 transitions directly from REPORT-PENDING to GATE-BLOCKED with a non-zero exit status
    And diagnostic output identifies the missing or invalid report path without crashing with an unhandled exception
