# language: en
# Source: specs/product/sb-087-fail-2-missing-engine-tool.md
@SB-087-FAIL-2-MISSING-ENGINE-TOOL @automated @regression @UC-087-POLYGLOT-MUTATION-ENGINES @BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
Feature: Fail Closed When the Tool of a Selected Mutation Engine Is Not Installed
  Scenario: Fail Closed When the Tool of a Selected Mutation Engine Is Not Installed
    Given a workspace whose detected or selected engine is cargo-mutants
    And the cargo-mutants tool is not resolvable on the host
    When aisdlc verify mutation --run evaluates gate AISDLC007
    Then gate AISDLC007 transitions from ENGINE-RESOLUTION to GATE-BLOCKED with a non-zero exit code without spawning a shell
    And the AISDLC007 diagnostic names the missing engine tool and an installation remediation
    And the engine is never silently skipped or reported as passing
    And aisdlc doctor reports the cargo-mutants engine as unavailable for the Rust stack with the same remediation
