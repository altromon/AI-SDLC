# language: en
# Source: specs/product/sb-086-fail-3-license-violation-or-baseline-write-error.md
@SB-086-FAIL-3-LICENSE-VIOLATION-OR-BASELINE-WRITE-ERROR @automated @regression @UC-086-MUTATION-TESTING-GATE-AND-RATCHET @BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
Feature: Block Gate AISDLC007 on Transitive License Policy Violation or Unsafe Baseline Persistence Failure
  Scenario: Block Gate AISDLC007 on Transitive License Policy Violation or Unsafe Baseline Persistence Failure
    Given a workspace where a transitive Stryker dependency violates license-policy.yaml or quality-baseline.json cannot be written atomically during --update-baseline
    When license verification or baseline persistence runs for gate AISDLC007
    Then verification transitions to GATE-BLOCKED and returns a non-zero exit code
    And pre-existing AST violation records in quality-baseline.json are never partially truncated or lost on write failure
    And disallowed licenses or stale THIRD_PARTY_NOTICES.md attributions are surfaced before integration
