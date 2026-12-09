# language: en
# Source: specs/product/sb-087-nominal-legacy-mutation-baseline-compat.md
@SB-087-NOMINAL-LEGACY-MUTATION-BASELINE-COMPAT @automated @regression @UC-087-POLYGLOT-MUTATION-ENGINES @BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
Feature: Keep CHG-086 Legacy Mutation Baseline Working as the stryker-js Baseline
  Scenario: Keep CHG-086 Legacy Mutation Baseline Working as the stryker-js Baseline
    Given a Stryker-only workspace whose quality-baseline.json holds only the CHG-086 top-level mutation block without mutation.engines entries
    And a valid Stryker mutation report whose score meets the legacy baseline
    When aisdlc verify mutation evaluates gate AISDLC007 without --engine
    Then the stryker-js engine is ratcheted against the legacy top-level mutation baseline
    And the verdict, exit code, and existing CHG-086 output fields are identical to CHG-086 behaviour
    And a score below the legacy baseline still blocks gate AISDLC007
