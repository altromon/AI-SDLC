---
id: LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Element Inspector Integration with CodeGraphService for Code-Level Traceability"
status: active
subject: TERM-078-INSPECTOR-CODE-GRAPH
states:
  - id: STATE-078-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-078-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-078-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-078-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-078-START
    title: Iniciar Evaluación
    from:
      - STATE-078-PENDING
    to: STATE-078-EVALUATING
    trigger: El actor invoca UC-078-INSPECTOR-CODE-GRAPH
  - id: TR-078-PASS
    title: Completar Operación Conforme
    from:
      - STATE-078-EVALUATING
    to: STATE-078-COMPLETED
    trigger: "se ejecuta UC-078-INSPECTOR-CODE-GRAPH con entradas y artefactos conformes"
  - id: TR-078-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-078-EVALUATING
    to: STATE-078-FAILED
    trigger: "se ejecuta UC-078-INSPECTOR-CODE-GRAPH con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-078-INSPECTOR-CODE-GRAPH` y `FR-078-INSPECTOR-CODE-GRAPH-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-078-COMPLETED` sin satisfacer las invariantes de `FR-078-INSPECTOR-CODE-GRAPH-001`.

## Semántica de Estados

- `STATE-078-PENDING`: estado inicial antes de invocar la operación.
- `STATE-078-EVALUATING`: estado intermedio de validación determinista.
- [STATE-078-COMPLETED -> NOMINAL]
- [STATE-078-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-078-START`: `STATE-078-PENDING -> STATE-078-EVALUATING` al iniciar `UC-078-INSPECTOR-CODE-GRAPH`.
- `TR-078-PASS`: `STATE-078-EVALUATING -> STATE-078-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-078-FAIL`: `STATE-078-EVALUATING -> STATE-078-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
