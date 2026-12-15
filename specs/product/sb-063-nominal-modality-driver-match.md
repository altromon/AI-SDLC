---
id: SB-063-NOMINAL-MODALITY-DRIVER-MATCH
type: structured-behaviour
title: Aprobación del Gate UI/E2E con firma de driver real por modalidad
status: draft
illustrates:
  - UC-063-UI-E2E-MODALITY-GATE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-063-UI-E2E-MODALITY-GATE-LIFECYCLE
  transition: TR-063-PASS-MODALITY-GATE
given:
  - un repositorio con componentes UI en Web, Desktop, Console o Mobile
  - pruebas UI/E2E que referencian cada componente y usan una firma real del driver de su modalidad
when: se ejecuta verifyQualityGate en modo STRICT con política por defecto en memoria
then:
  - require_ui_component_tests es true por defecto aunque falte test_enforcement en quality-policy.yaml
  - untestedUiComponents resulta vacío y el Quality Gate aprueba
uses-terms:
  - TERM-063-UI-E2E-MODALITY-GATE
---

## Intención

[COVERS: NOMINAL]
Verifica la activación por defecto de `require_ui_component_tests: true` y la aceptación de pruebas auténticas en las 4 modalidades (`web`, `desktop`, `console`, `mobile`).

## Límites

Cubre `TR-063-PASS-MODALITY-GATE` (`MODALITY-SIGNATURE-AUDITING -> MODALITY-GATE-PASSED`) y `FR-063-UI-E2E-MODALITY-GATE-001`.
