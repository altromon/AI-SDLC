---
id: SPEC-CHG-038-SECURITY-SUPPRESSION-AUDIT
type: delivery-spec
change-id: CHG-038-SECURITY-SUPPRESSION-AUDIT
profile: minor
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-038-SECURITY-SUPPRESSION-AUDIT"
  - "@automated"
citations:
  - id: FR-038-SECURITY-SUPPRESSION-AUDIT-001
    digest: sha256:8921d17b9324dbb3833942fd17bb5395116b06477298a7c254897078bf9c07ad
    comment: Citación de requirement (Validación de Supresiones Auditadas con Expiración y Generación de SUPPRESSIONS_AUDIT.md)
verification:
  method: automated-test
  command: pnpm test packages/core/tests/security-suppressions.spec.ts
pdac-scope: cited
---

# Delivery Specification: CHG-038-SECURITY-SUPPRESSION-AUDIT

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-038-SECURITY-SUPPRESSION-AUDIT @functional @automated
Feature: Auditoría Obligatoria y Caducidad de Supresiones de Seguridad
  As a security auditor or developer
  I want security suppressions to require mandatory justification, expiration date, and approver
  So that unmanaged bypasses are eliminated and exceptions are auditable

  @nominal
  Scenario: Supresión válida con fecha futura es aceptada y registrada en inventario
    Given un hallazgo de seguridad acompañado de '// ai-sdlc:allow-sast rule="SAST-001" reason="Sanitizado en capa previa" expires="2099-01-01" approved-by="sec@empresa.com"'
    When se ejecuta la verificación de seguridad
    Then la supresión es clasificada como activa
    And el hallazgo correspondiente no bloquea el gate
    And la supresión se incluye en "reports/SUPPRESSIONS_AUDIT.md"

  @boundary
  Scenario: Supresión con formato incompleto o comentarios nosec es rechazada
    Given un hallazgo de seguridad acompañado de un comentario '// nosec' o supresión sin 'expires'
    When se ejecuta la verificación de seguridad
    Then la supresión es clasificada como inválida
    And el hallazgo de seguridad original permanece activo

  @invalid
  Scenario: Supresión expirada bloquea el Quality Gate
    Given un hallazgo de seguridad con supresión cuya fecha 'expires' es anterior a hoy
    When se ejecuta la verificación de seguridad
    Then la supresión es clasificada como expirada
    And el Quality Gate de seguridad falla con código de salida 1
```

---

## 2. Cybersecurity and Mitigation Scenarios (Abuse Scenarios)

```gherkin
@CHG-038-SECURITY-SUPPRESSION-AUDIT @security @mitigation
Feature: Mitigación contra Bypass no Autorizado de Reglas de Seguridad
  Scenario: Intento de silenciar vulnerabilidad crítica sin aprobación institucional
    Given una vulnerabilidad crítica con comentario de supresión sin aprobador válido
    When el motor SAST analiza el archivo
    Then la supresión es descartada y se reporta violación bloqueante
```
