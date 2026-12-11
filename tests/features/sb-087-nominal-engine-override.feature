# language: en
# Source: specs/product/sb-087-nominal-engine-override.md
@SB-087-NOMINAL-ENGINE-OVERRIDE @automated @regression @UC-087-POLYGLOT-MUTATION-ENGINES @BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
Feature: Restrict Gate AISDLC007 to a Single Engine with the --engine Override
  Scenario: Restrict Gate AISDLC007 to a Single Engine with the --engine Override
    Given a workspace in which several stacks are auto-detected
    And a valid report for the pitest engine
    When aisdlc verify mutation --engine pitest is executed
    Then only the pitest engine is resolved and evaluated, bypassing stack auto-detection
    And engines that were not selected are neither executed nor ratcheted and their baselines remain unchanged
    And an --engine value outside the supported engine ids is rejected with a non-zero exit code listing the supported ids
