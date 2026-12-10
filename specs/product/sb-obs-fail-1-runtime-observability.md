---
id: SB-OBS-FAIL-1-RUNTIME-OBSERVABILITY
type: structured-behaviour
title: "Rechazo determinista en Observabilidad Runtime con Logs Estructurados, Trazas y Métricas"
status: active
illustrates:
  - UC-OBS-001
covers-transition:
  lifecycle: LC-OBS-RUNTIME-OBSERVABILITY-LIFECYCLE
  transition: TR-OBS-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-OBS-001"
when: "se ejecuta UC-OBS-001 con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-OBS-RUNTIME-OBSERVABILITY
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-OBS-001` y `FR-009-RUNTIME-OBSERVABILITY-001`.

## Límites

Cubre `TR-OBS-FAIL` (`STATE-OBS-EVALUATING -> STATE-OBS-FAILED`) en `LC-OBS-RUNTIME-OBSERVABILITY-LIFECYCLE`.
