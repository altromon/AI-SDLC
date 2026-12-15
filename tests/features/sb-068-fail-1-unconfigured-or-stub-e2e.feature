# language: en
# Source: specs/product/sb-068-fail-1-unconfigured-or-stub-e2e.md
@SB-068-FAIL-1-UNCONFIGURED-OR-STUB-E2E @automated @regression @UC-068-LANGUAGE-AGNOSTIC-TEST-STACK @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Return null on unconfigured stack and block stub Web E2E tests
  Scenario: Return null on unconfigured stack and block stub Web E2E tests
    Given an empty repository without manifests or Phase 0 stack config, or a stub Web E2E test without driver signatures
    When detectDefaultScaffoldLanguage or verifyQualityGate executes
    Then detectDefaultScaffoldLanguage returns null without generating spurious .steps.ts files
    And verifyQualityGate rejects the stub Web E2E test in untestedUiComponents
