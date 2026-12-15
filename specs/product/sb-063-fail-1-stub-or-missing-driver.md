---
id: SB-063-FAIL-1-STUB-OR-MISSING-DRIVER
type: structured-behaviour
title: Bloqueo del Quality Gate ante prueba stub o ausencia de driver real
status: draft
illustrates:
  - UC-063-UI-E2E-MODALITY-GATE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-063-UI-E2E-MODALITY-GATE-LIFECYCLE
  transition: TR-063-BLOCK-STUB-OR-UNTESTED
given:
  - un componente UI detectado en src/ bajo alguna de las cuatro modalidades
  - una prueba stub que solo menciona el componente en comentarios o ruta o carece de firma de driver de su modalidad
when: se ejecuta verifyQualityGate en modo STRICT
then:
  - isUiComponentTested retorna false tras stripTestComments
  - el componente se reporta en untestedUiComponents y el Quality Gate falla
uses-terms:
  - TERM-063-UI-E2E-MODALITY-GATE
---

## Intención

[COVERS: FAIL-1]
Verifica el rechazo de pruebas stub, comentarios engañosos o drivers de otra modalidad incompatible en `auditUiComponents()`.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-063-UI-E2E-MODALITY-GATE` y `TR-063-BLOCK-STUB-OR-UNTESTED`.
