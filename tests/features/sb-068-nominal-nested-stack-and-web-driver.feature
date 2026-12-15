# language: en
# Source: specs/product/sb-068-nominal-nested-stack-and-web-driver.md
@SB-068-NOMINAL-NESTED-STACK-AND-WEB-DRIVER @automated @regression @UC-068-LANGUAGE-AGNOSTIC-TEST-STACK @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Detect nested non-Node stack and accept native Playwright Web E2E driver
  Scenario: Detect nested non-Node stack and accept native Playwright Web E2E driver
    Given a repository with a nested manifest under src/ or Phase 0 config and no root package.json
    And a web UI component tested with its native-language Playwright API
    When detectDefaultScaffoldLanguage and verifyQualityGate execute
    Then detectDefaultScaffoldLanguage returns the native stack language without falling back to ts
    And MODALITY_DRIVER_SIGNATURES.web accepts the native Playwright test and untestedUiComponents is empty
