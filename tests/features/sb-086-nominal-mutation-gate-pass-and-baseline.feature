# language: en
# Source: specs/product/sb-086-nominal-mutation-gate-pass-and-baseline.md
@SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE @automated @regression @UC-086-MUTATION-TESTING-GATE-AND-RATCHET @BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
Feature: Mutation Testing Gate AISDLC007 Passes Ratchet Evaluation, Updates Baseline Safely, and Runs Cached in CI
  Scenario: Mutation Testing Gate AISDLC007 Passes Ratchet Evaluation, Updates Baseline Safely, and Runs Cached in CI
    Given a workspace configured with Stryker vitest-runner covering packages/core, packages/cli, and packages/mcp with compliant transitive licenses
    And a quality-baseline.json file containing existing AST violations and a registered TERM-086-MUTATION-SCORE-BASELINE with ratchet_mode enabled in quality-policy.yaml
    And a valid Stryker JSON mutation report whose computed mutation score meets or exceeds the registered baseline
    When aisdlc verify mutation or aisdlc verify all evaluates gate AISDLC007
    Then gate AISDLC007 parses the Stryker mutation report, computes the aggregate mutation score, and transitions to GATE-PASSED with exit code 0
    And running with --update-baseline persists the new mutation score in quality-baseline.json while preserving all existing AST violation entries intact
    And aisdlc verify all evaluates AISDLC007 automatically when a mutation report exists or --with-mutation is passed and skips Stryker locally otherwise
    And CI pull request runs use --incremental with TERM-086-INCREMENTAL-MUTATION-CACHE while main and release/* execute full mutation runs
