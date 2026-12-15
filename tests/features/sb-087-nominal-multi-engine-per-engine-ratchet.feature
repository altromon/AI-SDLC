# language: en
# Source: specs/product/sb-087-nominal-multi-engine-per-engine-ratchet.md
@SB-087-NOMINAL-MULTI-ENGINE-PER-ENGINE-RATCHET @automated @regression @UC-087-POLYGLOT-MUTATION-ENGINES @BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
Feature: Run All Auto-Detected Engines and Ratchet Each Engine Against Its Own Baseline
  Scenario: Run All Auto-Detected Engines and Ratchet Each Engine Against Its Own Baseline
    Given a workspace in which several stacks are auto-detected, for example TypeScript and Python
    And a quality-baseline.json with mutation.engines entries for the detected engines and existing AST violations
    And valid reports for every detected engine whose scores meet their own baselines and min_mutation_score
    When aisdlc verify mutation --update-baseline is executed without --engine
    Then every auto-detected engine is evaluated and gate AISDLC007 transitions to GATE-PASSED with exit code 0
    And the output and JSON payload report a separate score, baseline, and verdict per engine
    And quality-baseline.json stores each evaluated engine under mutation.engines.<engine> while AST violations and baselines of non-evaluated engines remain unchanged
