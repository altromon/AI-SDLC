---
id: LC-063-UI-E2E-MODALITY-GATE-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Verificación de Modalidad UI y E2E
status: draft
subject: TERM-063-UI-E2E-MODALITY-GATE
states:
  - id: UI-DISCOVERY-PENDING
    title: Descubrimiento de Componentes UI Pendiente
    initial: true
  - id: MODALITY-SIGNATURE-AUDITING
    title: Auditando Firmas de Driver E2E por Modalidad
  - id: MODALITY-GATE-PASSED
    title: Auditoría de Modalidad UI/E2E Aprobada
    terminal: true
  - id: MODALITY-GATE-BLOCKED
    title: Auditoría de Modalidad UI/E2E Bloqueada
    terminal: true
transitions:
  - id: TR-063-DISCOVER-COMPONENTS
    title: Descubrir Componentes UI y Pruebas en 4 Modalidades
    from:
      - UI-DISCOVERY-PENDING
    to: MODALITY-SIGNATURE-AUDITING
    trigger: verifyQualityGate activa require_ui_component_tests por defecto o detecta componentes UI
  - id: TR-063-PASS-MODALITY-GATE
    title: Aprobar cuando Todo Componente Tiene Firma de Driver Válida
    from:
      - MODALITY-SIGNATURE-AUDITING
    to: MODALITY-GATE-PASSED
    trigger: Cada componente UI tiene prueba con su nombre y firma de driver de su modalidad o política explícita desactivada
  - id: TR-063-BLOCK-STUB-OR-UNTESTED
    title: Bloquear ante Componente Sin Prueba o Stub Sin Driver Real
    from:
      - MODALITY-SIGNATURE-AUDITING
    to: MODALITY-GATE-BLOCKED
    trigger: Al menos un componente carece de prueba E2E con firma de driver real tras limpiar comentarios
---

## Propósito

Define la máquina de estados determinista para la auditoría UI/E2E por modalidad (`web`, `desktop`, `console`, `mobile`) en `UC-063-UI-E2E-MODALITY-GATE`.

## Invariantes

Ningún componente UI pasa el Quality Gate en modo `STRICT` mediante archivos vacíos, comentarios o cadenas literales sin driver real de su modalidad.

## Semántica de Estados

- `UI-DISCOVERY-PENDING`: estado inicial al invocar `verifyQualityGate()`.
- `MODALITY-SIGNATURE-AUDITING`: estado intermedio donde se resuelve la modalidad en 2 niveles de precedencia y se inspecciona el cuerpo limpio (`stripTestComments`).
- [MODALITY-GATE-PASSED -> NOMINAL]
- [MODALITY-GATE-BLOCKED -> FAIL]

## Semántica de Transiciones

- `TR-063-DISCOVER-COMPONENTS`: `UI-DISCOVERY-PENDING -> MODALITY-SIGNATURE-AUDITING` cuando `require_ui_component_tests` está activo y existen componentes UI.
- `TR-063-PASS-MODALITY-GATE`: `MODALITY-SIGNATURE-AUDITING -> MODALITY-GATE-PASSED` con `untestedUiComponents = []`.
- `TR-063-BLOCK-STUB-OR-UNTESTED`: `MODALITY-SIGNATURE-AUDITING -> MODALITY-GATE-BLOCKED` reportando los componentes en `untestedUiComponents`.

## Límites

Aplica de forma estática y 100% offline sobre `src/`, `lib/` y `tests/` sin lanzar navegadores ni procesos externos.
