# language: en
# Source: specs/product/sb-087-nominal-engine-report-normalization.md
@SB-087-NOMINAL-ENGINE-REPORT-NORMALIZATION @automated @regression @UC-087-POLYGLOT-MUTATION-ENGINES @BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
Feature: Normalize Each Supported Engine Native Report into a Deterministic Mutation Report Summary
  Scenario: Normalize Each Supported Engine Native Report into a Deterministic Mutation Report Summary
    Given a realistic native report fixture for each engine stryker-js, stryker-net, pitest, mutmut, cargo-mutants, and gremlins with known killed, survived, timeout, no coverage, compile error, and ignored mutant counts
    And no mutation tool installed on the host
    When aisdlc verify mutation --engine <id> --report <fixture> evaluates gate AISDLC007 for each engine
    Then each fixture normalizes into a mutation report summary whose counts and score equal the expected values for that engine
    And normalizing the same fixture twice yields byte-identical summaries
    And the gate output identifies the evaluated engine id alongside its summary
