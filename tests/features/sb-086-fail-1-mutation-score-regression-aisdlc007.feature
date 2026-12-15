# language: en
# Source: specs/product/sb-086-fail-1-mutation-score-regression-aisdlc007.md
@SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007 @automated @regression @UC-086-MUTATION-TESTING-GATE-AND-RATCHET @BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
Feature: Block Gate AISDLC007 When Mutation Score Regresses Below Baseline Under Ratchet Mode
  Scenario: Block Gate AISDLC007 When Mutation Score Regresses Below Baseline Under Ratchet Mode
    Given a quality-baseline.json file with a registered TERM-086-MUTATION-SCORE-BASELINE and ratchet_mode enabled in quality-policy.yaml
    And a valid Stryker JSON mutation report whose computed mutation score is lower than the registered baseline score
    When aisdlc verify mutation or aisdlc verify all evaluates gate AISDLC007
    Then gate AISDLC007 transitions to GATE-BLOCKED and exits with a non-zero status code
    And diagnostic output reports the current mutation score, the registered baseline score, and the negative regression delta
    And quality-baseline.json remains unchanged without lowering the registered floor
