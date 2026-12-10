---
id: FR-063-UI-E2E-MODALITY-GATE-001
type: functional-requirement
title: deterministic-polyglot-ui-e2e-modality-gate
status: draft
derived-from:
  - UC-063-UI-E2E-MODALITY-GATE
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-063-NOMINAL-MODALITY-DRIVER-MATCH
  - scenario-ref: SB-063-FAIL-1-STUB-OR-MISSING-DRIVER
uses-terms:
  - TERM-063-UI-E2E-MODALITY-GATE
---

## Requisito
1. `createDefaultQualityPolicy()` en `packages/core/src/verifiers/quality-gate.ts` DEBE inicializar `require_ui_component_tests: true` por defecto en memoria, salvo desactivación explícita.
2. `UI_COMPONENT_EXTENSIONS`, `DEFAULT_UI_COMPONENT_PATTERNS`, `extractUiComponentName()` y `DEFAULT_UI_TEST_PATTERNS` en `packages/core/src/verifiers/test-discovery.ts` DEBEN cubrir las 4 modalidades (`web`, `desktop`, `console`, `mobile`) incluyendo estructuras monorepo y excluyendo archivos auxiliares no-componente.
3. `detectUiComponentModality(filePath)` DEBE resolver la modalidad en dos niveles de precedencia y `stripTestComments(content)` DEBE eliminar comentarios antes de evaluar referencias y firmas de driver.
4. `isUiComponentTested()` y `auditUiComponents()` DEBEN exigir referencia al componente y al menos una firma determinista del driver E2E de su modalidad (`Playwright`/DOM en Web, `FlaUI`/UIAutomation en Desktop, ejecución de proceso/runner CLI en Console, `WidgetTester`/`XCUIApplication`/`Espresso`/`Maestro`/`Detox` en Mobile).

## Justificación
Impide que componentes de interfaz pasen el Quality Gate con pruebas stub o vacías, manteniendo verificación estática determinista y multiplataforma.
