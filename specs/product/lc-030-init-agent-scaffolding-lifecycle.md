---
id: LC-030-INIT-AGENT-SCAFFOLDING-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Scaffolding de Reglas de Agente en Inicialización de Proyecto
status: active
subject: TERM-030-INIT-AGENT-SCAFFOLDING
states:
  - id: STATE-030-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-030-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-030-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-030-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-030-PASS
    title: Completar Operación Conforme
    from:
      - STATE-030-EVALUATING
    to: STATE-030-COMPLETED
    trigger: se ejecuta el comando "aisdlc init"
  - id: TR-030-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-030-EVALUATING
    to: STATE-030-FAILED
    trigger: se intenta ejecutar "aisdlc init" sobre dicha ruta
  - id: TR-030-START
    title: Iniciar Evaluación
    from:
      - STATE-030-PENDING
    to: STATE-030-EVALUATING
    trigger: El actor invoca UC-030-INIT-AGENT-SCAFFOLDING
---

## Propósito

Define la máquina de estados determinista para `UC-030-INIT-AGENT-SCAFFOLDING` y `FR-030-INIT-AGENT-SCAFFOLDING-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-030-COMPLETED` sin satisfacer las invariantes de `FR-030-INIT-AGENT-SCAFFOLDING-001`.

## Semántica de Estados

- `STATE-030-PENDING`: estado inicial antes de invocar la operación.
- `STATE-030-EVALUATING`: estado intermedio de validación determinista.
- [STATE-030-COMPLETED -> NOMINAL]
- [STATE-030-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-030-START`: `STATE-030-PENDING -> STATE-030-EVALUATING` al iniciar `UC-030-INIT-AGENT-SCAFFOLDING`.
- `TR-030-PASS`: `STATE-030-EVALUATING -> STATE-030-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-030-FAIL`: `STATE-030-EVALUATING -> STATE-030-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-030-INIT-AGENT-SCAFFOLDING-001` en `BC-OPERATOR-INTERFACE`.
