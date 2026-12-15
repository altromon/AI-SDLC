# language: en
# Source: specs/product/lc-084-verification-evidence-lifecycle.md
@LC-084-VERIFICATION-EVIDENCE-LIFECYCLE @invalid @sneak-path
Feature: BDD Verification Evidence Lifecycle
  Scenario Outline: Disallowed sneak-path transitions
    Given the lifecycle is in state "<state>"
    When trigger "<trigger>" is applied
    Then the transition is rejected

    Examples:
      | state | trigger |
      | EMITTED | BDD suite execution completes |
      | EMITTED | Verification requested without evidence file |
      | PENDING | Evidence digest stale or schema invalid |
      | PENDING | Evidence passes schema and digest checks |
