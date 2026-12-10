---
id: UC-063-UI-E2E-MODALITY-GATE
type: use-case
title: Verificación determinista de pruebas UI y E2E por modalidad (Web Playwright, Desktop FlaUI, Consola CLI/TUI y Mobile) en el Quality Gate
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-063-UI-E2E-MODALITY-GATE
---

# UC-063-UI-E2E-MODALITY-GATE: Verificación determinista de pruebas UI y E2E por modalidad

## Resumen
As a ACT-HUMAN-ENGINEER
I want que el Quality Gate de `@aisdlc/core` active por defecto `require_ui_component_tests: true` en memoria, descubra componentes y pruebas UI/E2E en las 4 modalidades (**Web**, **Desktop**, **Consola CLI/TUI** y **Mobile**) y verifique determinísticamente la firma del driver real correspondiente a su modalidad
To impedir que componentes de interfaz o comandos interactivos pasen el Quality Gate mediante tests stub sin ejercitar un driver de la modalidad.

## Precondiciones
- `[PRE-1]` El repositorio cuenta con archivos fuente bajo los directorios objetivo de `QualityPolicy` (`target_directories`) y se invoca `verifyQualityGate(options)`.

## Flujo Principal
1. El ingeniero o agente ejecuta `verifyQualityGate(options)` (`UI-DISCOVERY-PENDING -> MODALITY-SIGNATURE-AUDITING`).
2. `createDefaultQualityPolicy()` inicializa `require_ui_component_tests: true` por defecto en memoria, salvo desactivación explícita (`require_ui_component_tests: false` o `requireUiComponentTests: false`).
3. `auditUiComponents()` descubre componentes UI de las 4 modalidades excluyendo archivos auxiliares (`index`, `types`, `constants`, `styles`, `main`, `app`, `setup`, `cli`, `.d.ts`) y recopila pruebas con `collectUiTestFiles()`.
4. `isUiComponentTested()` valida sobre el cuerpo limpio (`stripTestComments`) la referencia al componente y al menos una firma de driver real de su modalidad (`MODALITY-SIGNATURE-AUDITING -> MODALITY-GATE-PASSED`).

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si un componente UI carece de prueba E2E o la prueba solo lo menciona en la ruta, en comentarios o sin firma de driver real compatible con su modalidad, `isUiComponentTested()` retorna `false` y el Quality Gate falla reportándolo en `untestedUiComponents` (`MODALITY-GATE-BLOCKED`).

## Restricciones No Funcionales
- **Determinismo Offline**: Análisis estático puro sin lanzar navegadores ni procesos externos y cero regresiones en repositorios sin componentes UI.
