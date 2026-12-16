---
id: SPEC-CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
type: delivery-spec
change-id: CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
profile: minor
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE"
  - "@automated"
citations:
  - id: UC-063-UI-E2E-MODALITY-GATE
    digest: sha256:9883aba86e0c62a14bac56b2b15050b7aada3268dfee3b3d8a52dad3e802ce4e
    comment: Citación de use-case (Verificación determinista de pruebas UI y E2E por modalidad (Web Playwright, Desktop FlaUI, Consola CLI/TUI y Mobile) en el Quality Gate)
  - id: FR-063-UI-E2E-MODALITY-GATE-001
    digest: sha256:0eef226d8136855f101908d6ecc4302d14ee0dee711b250b205ae60274835e62
    comment: Artefacto derivado de UC-063-UI-E2E-MODALITY-GATE
  - id: CMP-063-UI-E2E-MODALITY-GATE
    digest: sha256:3a636075ec06a93c90ad5e59dcbfa92c424449193e5b64d498536f2fac3ff56d
    comment: Componente arquitectónico del gate determinista políglota de pruebas UI y E2E por modalidad
pdac-scope: cited
---

# Delivery Specification: CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE @functional @automated
Feature: Exhaustive UI interactive-element E2E coverage enforcement in Quality Gate and agent-auditor
  As an AI-SDLC Quality Gate and transversal auditor
  I want to verify that every UI component with interactive controls is exercised with real interactive E2E driver actions and element identifier coverage
  So that shallow smoke-only tests cannot bypass UI/E2E quality verification

  @nominal
  Scenario: Interactive UI component with real E2E actions and at least one alias per element group covered passes Quality Gate
    Given a UI component containing interactive elements with multi-attribute testable identifiers
    And a matching UI/E2E test for its modality exercising real interactive driver actions and referencing at least one alias per element group
    When verifyQualityGate executes with verify_ui_interactive_elements enabled
    Then the component passes auditUiComponents with zero untestedUiComponents

  @boundary
  Scenario Outline: Backward compatibility, case sensitivity, and interactive control extraction across stacks
    Given a UI component of stack "<stack>" containing "<interactive_count>" interactive elements
    When auditUiComponents evaluates the component against a "<test_kind>" UI/E2E test
    Then the Quality Gate reports status "<expected>"

    Examples:
      | stack             | interactive_count | test_kind             | expected |
      | display-only-html | 0                 | smoke-goto            | accepted |
      | blazor-bootstrap  | 2                 | interactive-full      | accepted |
      | xaml-desktop      | 2                 | interactive-full      | accepted |
      | react-tsx-arrow   | 1                 | interactive-full      | accepted |

  @invalid
  Scenario Outline: Smoke-only tests, string-spoofed actions, substring collisions, and uncovered interactive elements are rejected in STRICT mode
    Given a UI component with interactive controls and explicit identifiers
    When auditUiComponents evaluates a defective test of kind "<defect_kind>"
    Then the Quality Gate blocks the component and reports "<diagnostic_field>"

    Examples:
      | defect_kind               | diagnostic_field          |
      | smoke-only-goto           | missingInteractiveActions |
      | string-literal-spoof      | missingInteractiveActions |
      | commented-out-click       | missingInteractiveActions |
      | missing-element-testid    | untestedElements          |
      | substring-id-collision    | untestedElements          |
```

---

## 2. Cybersecurity and Mitigation Scenarios (Abuse Scenarios)

```gherkin
@CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE @security @mitigation
Feature: Security Mitigation for CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
  Scenario: Comment-injection, string-literal spoofing, JSX arrow/generic evasion, and ReDoS resistance in static UI scanners
    Given an adversarial UI component or E2E test containing commented-out clicks, string-spoofed ".click()" literals, JSX arrow attributes, generic types like Array<Button>, mid-string Razor "@item.Id" interpolation, or malformed unclosed tags
    When extractInteractiveUiElements and hasInteractiveDriverAction analyze the payload offline
    Then spoofed or commented interactive actions are rejected, dynamic or non-UI generic tokens are ignored, and parsing completes in linear time without executing untrusted code
```
