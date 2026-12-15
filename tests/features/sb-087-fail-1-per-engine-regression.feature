# language: en
# Source: specs/product/sb-087-fail-1-per-engine-regression.md
@SB-087-FAIL-1-PER-ENGINE-REGRESSION @automated @regression @UC-087-POLYGLOT-MUTATION-ENGINES @BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
Feature: Block Gate AISDLC007 When Any Single Engine Regresses Below Its Own Baseline
  Scenario: Block Gate AISDLC007 When Any Single Engine Regresses Below Its Own Baseline
    Given a multi-stack workspace with per-engine baselines and ratchet enforcement enabled
    And valid reports in which one engine scores below its own baseline or below min_mutation_score while the other engines score above theirs
    When aisdlc verify mutation evaluates gate AISDLC007 for all detected engines
    Then gate AISDLC007 transitions to GATE-BLOCKED with a non-zero exit code
    And the diagnostic names the regressing engine with its current score, threshold, and delta
    And higher scores of the other engines do not compensate for the regressing engine
    And no baseline is updated even when --update-baseline is requested
