---
id: LC-OBS-RUNTIME-OBSERVABILITY-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Observabilidad Runtime con Logs Estructurados, Trazas y Métricas"
status: active
subject: TERM-OBS-RUNTIME-OBSERVABILITY
states:
  - id: STATE-OBS-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-OBS-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-OBS-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-OBS-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-OBS-START
    title: Iniciar Evaluación
    from:
      - STATE-OBS-PENDING
    to: STATE-OBS-EVALUATING
    trigger: El actor invoca UC-OBS-001
  - id: TR-OBS-PASS
    title: Completar Operación Conforme
    from:
      - STATE-OBS-EVALUATING
    to: STATE-OBS-COMPLETED
    trigger: "se ejecuta UC-OBS-001 con entradas y artefactos conformes"
  - id: TR-OBS-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-OBS-EVALUATING
    to: STATE-OBS-FAILED
    trigger: "se ejecuta UC-OBS-001 con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-OBS-001` y `FR-009-RUNTIME-OBSERVABILITY-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-OBS-COMPLETED` sin satisfacer las invariantes de `FR-009-RUNTIME-OBSERVABILITY-001`.

## Semántica de Estados

- `STATE-OBS-PENDING`: estado inicial antes de invocar la operación.
- `STATE-OBS-EVALUATING`: estado intermedio de validación determinista.
- [STATE-OBS-COMPLETED -> NOMINAL]
- [STATE-OBS-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-OBS-START`: `STATE-OBS-PENDING -> STATE-OBS-EVALUATING` al iniciar `UC-OBS-001`.
- `TR-OBS-PASS`: `STATE-OBS-EVALUATING -> STATE-OBS-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-OBS-FAIL`: `STATE-OBS-EVALUATING -> STATE-OBS-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
