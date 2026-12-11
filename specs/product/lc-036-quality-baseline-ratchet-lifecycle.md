---
id: LC-036-QUALITY-BASELINE-RATCHET-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Mecanismo de Baseline y Modo Trinquete en Quality Gate para Código Heredado
status: active
subject: TERM-036-QUALITY-BASELINE-RATCHET
states:
  - id: STATE-036-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-036-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-036-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-036-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-036-PASS
    title: Completar Operación Conforme
    from:
      - STATE-036-EVALUATING
    to: STATE-036-COMPLETED
    trigger: se ejecuta "aisdlc verify quality" en modo ratchet
  - id: TR-036-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-036-EVALUATING
    to: STATE-036-FAILED
    trigger: se modifica la función incrementando su complejidad a 15
  - id: TR-036-START
    title: Iniciar Evaluación
    from:
      - STATE-036-PENDING
    to: STATE-036-EVALUATING
    trigger: El actor invoca UC-036-QUALITY-BASELINE-RATCHET
---

## Propósito

Define la máquina de estados determinista para `UC-036-QUALITY-BASELINE-RATCHET` y `FR-036-QUALITY-BASELINE-RATCHET-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-036-COMPLETED` sin satisfacer las invariantes de `FR-036-QUALITY-BASELINE-RATCHET-001`.

## Semántica de Estados

- `STATE-036-PENDING`: estado inicial antes de invocar la operación.
- `STATE-036-EVALUATING`: estado intermedio de validación determinista.
- [STATE-036-COMPLETED -> NOMINAL]
- [STATE-036-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-036-START`: `STATE-036-PENDING -> STATE-036-EVALUATING` al iniciar `UC-036-QUALITY-BASELINE-RATCHET`.
- `TR-036-PASS`: `STATE-036-EVALUATING -> STATE-036-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-036-FAIL`: `STATE-036-EVALUATING -> STATE-036-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-036-QUALITY-BASELINE-RATCHET-001` en `BC-AI-SDLC-GOVERNANCE`.
