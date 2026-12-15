# language: en
# Source: specs/product/lc-083-pdac-lifecycle.md
@LC-083-PDAC-LIFECYCLE @invalid @sneak-path
Feature: PDaC v0.3 Artifact Validation Lifecycle
  Scenario Outline: Disallowed sneak-path transitions
    Given the lifecycle is in state "<state>"
    When trigger "<trigger>" is applied
    Then the transition is rejected

    Examples:
      | state | trigger |
      | DRAFT | Diagnostic errors detected |
      | DRAFT | Zero diagnostic errors |
      | VALIDATED | Validation requested |
