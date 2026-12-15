# language: en
# Source: specs/product/lc-085-pdac-v5-migration-lifecycle.md
@LC-085-PDAC-V5-MIGRATION-LIFECYCLE @invalid @sneak-path
Feature: PDaC v5.0.0 Workspace Migration Lifecycle
  Scenario Outline: Disallowed sneak-path transitions
    Given the lifecycle is in state "<state>"
    When trigger "<trigger>" is applied
    Then the transition is rejected

    Examples:
      | state | trigger |
      | BACKED-UP | Backup snapshot creation fails |
      | BACKED-UP | Migration backup snapshot requested |
      | LEGACY-V4 | Rename collision, schema validation error, or parity check failure occurs |
      | LEGACY-V4 | Two-step lowercase rename, v1alpha2 schema rewrite, and agent sync succeed |
