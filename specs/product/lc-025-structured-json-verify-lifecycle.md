---
id: LC-025-STRUCTURED-JSON-VERIFY-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Verificación Determinista con Salida Estructurada JSON
status: active
subject: TERM-025-STRUCTURED-JSON-VERIFY
states:
  - id: STATE-025-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-025-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-025-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-025-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-025-PASS
    title: Completar Operación Conforme
    from:
      - STATE-025-EVALUATING
    to: STATE-025-COMPLETED
    trigger: se ejecuta el comando de verificación con "--json"
  - id: TR-025-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-025-EVALUATING
    to: STATE-025-FAILED
    trigger: se ejecuta el comando de verificación con "--json"
  - id: TR-025-START
    title: Iniciar Evaluación
    from:
      - STATE-025-PENDING
    to: STATE-025-EVALUATING
    trigger: El actor invoca UC-025-STRUCTURED-JSON-VERIFY
---

## Propósito

Define la máquina de estados determinista para `UC-025-STRUCTURED-JSON-VERIFY` y `FR-025-STRUCTURED-JSON-VERIFY-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-025-COMPLETED` sin satisfacer las invariantes de `FR-025-STRUCTURED-JSON-VERIFY-001`.

## Semántica de Estados

- `STATE-025-PENDING`: estado inicial antes de invocar la operación.
- `STATE-025-EVALUATING`: estado intermedio de validación determinista.
- [STATE-025-COMPLETED -> NOMINAL]
- [STATE-025-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-025-START`: `STATE-025-PENDING -> STATE-025-EVALUATING` al iniciar `UC-025-STRUCTURED-JSON-VERIFY`.
- `TR-025-PASS`: `STATE-025-EVALUATING -> STATE-025-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-025-FAIL`: `STATE-025-EVALUATING -> STATE-025-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-025-STRUCTURED-JSON-VERIFY-001` en `BC-OPERATOR-INTERFACE`.
