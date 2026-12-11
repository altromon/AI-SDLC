---
id: LC-031-WORKFLOW-AGENT-HANDOFF-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Handoff de Flujo entre Agentes Especializados
status: active
subject: TERM-031-WORKFLOW-AGENT-HANDOFF
states:
  - id: STATE-031-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-031-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-031-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-031-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-031-PASS
    title: Completar Operación Conforme
    from:
      - STATE-031-EVALUATING
    to: STATE-031-COMPLETED
    trigger: el agente concluye su fase y genera el handoff
  - id: TR-031-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-031-EVALUATING
    to: STATE-031-FAILED
    trigger: se valida el handoff frente a la plantilla agent-handoff
  - id: TR-031-START
    title: Iniciar Evaluación
    from:
      - STATE-031-PENDING
    to: STATE-031-EVALUATING
    trigger: El actor invoca UC-031-WORKFLOW-AGENT-HANDOFF
---

## Propósito

Define la máquina de estados determinista para `UC-031-WORKFLOW-AGENT-HANDOFF` y `FR-031-WORKFLOW-AGENT-HANDOFF-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-031-COMPLETED` sin satisfacer las invariantes de `FR-031-WORKFLOW-AGENT-HANDOFF-001`.

## Semántica de Estados

- `STATE-031-PENDING`: estado inicial antes de invocar la operación.
- `STATE-031-EVALUATING`: estado intermedio de validación determinista.
- [STATE-031-COMPLETED -> NOMINAL]
- [STATE-031-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-031-START`: `STATE-031-PENDING -> STATE-031-EVALUATING` al iniciar `UC-031-WORKFLOW-AGENT-HANDOFF`.
- `TR-031-PASS`: `STATE-031-EVALUATING -> STATE-031-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-031-FAIL`: `STATE-031-EVALUATING -> STATE-031-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-031-WORKFLOW-AGENT-HANDOFF-001` en `BC-AI-SDLC-GOVERNANCE`.
