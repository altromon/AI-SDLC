---
id: LC-026-AGENT-NATIVE-CONFIGS-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Configuración Nativa y Prevención de Deriva para Agentes
status: active
subject: TERM-026-AGENT-NATIVE-CONFIGS
states:
  - id: STATE-026-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-026-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-026-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-026-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-026-PASS
    title: Completar Operación Conforme
    from:
      - STATE-026-EVALUATING
    to: STATE-026-COMPLETED
    trigger: se ejecuta la sincronización de configuraciones nativas de agentes
  - id: TR-026-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-026-EVALUATING
    to: STATE-026-FAILED
    trigger: se ejecuta la verificación de deriva de reglas
  - id: TR-026-START
    title: Iniciar Evaluación
    from:
      - STATE-026-PENDING
    to: STATE-026-EVALUATING
    trigger: El actor invoca UC-026-AGENT-NATIVE-CONFIGS
---

## Propósito

Define la máquina de estados determinista para `UC-026-AGENT-NATIVE-CONFIGS` y `FR-026-AGENT-NATIVE-CONFIGS-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-026-COMPLETED` sin satisfacer las invariantes de `FR-026-AGENT-NATIVE-CONFIGS-001`.

## Semántica de Estados

- `STATE-026-PENDING`: estado inicial antes de invocar la operación.
- `STATE-026-EVALUATING`: estado intermedio de validación determinista.
- [STATE-026-COMPLETED -> NOMINAL]
- [STATE-026-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-026-START`: `STATE-026-PENDING -> STATE-026-EVALUATING` al iniciar `UC-026-AGENT-NATIVE-CONFIGS`.
- `TR-026-PASS`: `STATE-026-EVALUATING -> STATE-026-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-026-FAIL`: `STATE-026-EVALUATING -> STATE-026-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-026-AGENT-NATIVE-CONFIGS-001` en `BC-AI-SDLC-GOVERNANCE`.
