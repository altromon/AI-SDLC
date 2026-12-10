---
id: LC-041-BOUNDED-CONTEXT-TEMPLATE-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Plantilla Canónica de Bounded Context para Modelado DDD en Capa de Producto
status: active
subject: TERM-041-BOUNDED-CONTEXT-TEMPLATE
states:
  - id: STATE-041-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-041-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-041-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-041-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-041-PASS
    title: Completar Operación Conforme
    from:
      - STATE-041-EVALUATING
    to: STATE-041-COMPLETED
    trigger: se ejecuta la inicialización mediante "initProject"
  - id: TR-041-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-041-EVALUATING
    to: STATE-041-FAILED
    trigger: se ejecuta la verificación de integridad de scaffolding
  - id: TR-041-START
    title: Iniciar Evaluación
    from:
      - STATE-041-PENDING
    to: STATE-041-EVALUATING
    trigger: El actor invoca UC-041-BOUNDED-CONTEXT-TEMPLATE
---

## Propósito

Define la máquina de estados determinista para `UC-041-BOUNDED-CONTEXT-TEMPLATE` y `FR-041-BOUNDED-CONTEXT-TEMPLATE-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-041-COMPLETED` sin satisfacer las invariantes de `FR-041-BOUNDED-CONTEXT-TEMPLATE-001`.

## Semántica de Estados

- `STATE-041-PENDING`: estado inicial antes de invocar la operación.
- `STATE-041-EVALUATING`: estado intermedio de validación determinista.
- [STATE-041-COMPLETED -> NOMINAL]
- [STATE-041-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-041-START`: `STATE-041-PENDING -> STATE-041-EVALUATING` al iniciar `UC-041-BOUNDED-CONTEXT-TEMPLATE`.
- `TR-041-PASS`: `STATE-041-EVALUATING -> STATE-041-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-041-FAIL`: `STATE-041-EVALUATING -> STATE-041-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-041-BOUNDED-CONTEXT-TEMPLATE-001` en `BC-AI-SDLC-GOVERNANCE`.
