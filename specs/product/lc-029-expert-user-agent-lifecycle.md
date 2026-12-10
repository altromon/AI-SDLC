---
id: LC-029-EXPERT-USER-AGENT-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Evaluación de Usabilidad y Feedback por Agente Usuario Experto
status: active
subject: TERM-029-EXPERT-USER-AGENT
states:
  - id: STATE-029-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-029-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-029-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-029-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-029-PASS
    title: Completar Operación Conforme
    from:
      - STATE-029-EVALUATING
    to: STATE-029-COMPLETED
    trigger: agent-expert-user emite el informe siguiendo la plantilla canónica
  - id: TR-029-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-029-EVALUATING
    to: STATE-029-FAILED
    trigger: se valida la conformidad con la plantilla user-design-feedback
  - id: TR-029-START
    title: Iniciar Evaluación
    from:
      - STATE-029-PENDING
    to: STATE-029-EVALUATING
    trigger: El actor invoca UC-029-EXPERT-USER-AGENT
---

## Propósito

Define la máquina de estados determinista para `UC-029-EXPERT-USER-AGENT` y `FR-029-EXPERT-USER-AGENT-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-029-COMPLETED` sin satisfacer las invariantes de `FR-029-EXPERT-USER-AGENT-001`.

## Semántica de Estados

- `STATE-029-PENDING`: estado inicial antes de invocar la operación.
- `STATE-029-EVALUATING`: estado intermedio de validación determinista.
- [STATE-029-COMPLETED -> NOMINAL]
- [STATE-029-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-029-START`: `STATE-029-PENDING -> STATE-029-EVALUATING` al iniciar `UC-029-EXPERT-USER-AGENT`.
- `TR-029-PASS`: `STATE-029-EVALUATING -> STATE-029-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-029-FAIL`: `STATE-029-EVALUATING -> STATE-029-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-029-EXPERT-USER-AGENT-001` en `BC-AI-SDLC-GOVERNANCE`.
