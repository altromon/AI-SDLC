---
id: LC-027-ENV-OUTPUT-JSON-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Control de Formato JSON por Variables de Entorno
status: active
subject: TERM-027-ENV-OUTPUT-JSON
states:
  - id: STATE-027-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-027-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-027-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-027-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-027-PASS
    title: Completar Operación Conforme
    from:
      - STATE-027-EVALUATING
    to: STATE-027-COMPLETED
    trigger: se ejecuta un comando de verificación sin flags explícitos de formato
  - id: TR-027-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-027-EVALUATING
    to: STATE-027-FAILED
    trigger: se ejecuta el comando de verificación sin flags de formato
  - id: TR-027-START
    title: Iniciar Evaluación
    from:
      - STATE-027-PENDING
    to: STATE-027-EVALUATING
    trigger: El actor invoca UC-027-ENV-OUTPUT-JSON
---

## Propósito

Define la máquina de estados determinista para `UC-027-ENV-OUTPUT-JSON` y `FR-027-ENV-OUTPUT-JSON-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-027-COMPLETED` sin satisfacer las invariantes de `FR-027-ENV-OUTPUT-JSON-001`.

## Semántica de Estados

- `STATE-027-PENDING`: estado inicial antes de invocar la operación.
- `STATE-027-EVALUATING`: estado intermedio de validación determinista.
- [STATE-027-COMPLETED -> NOMINAL]
- [STATE-027-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-027-START`: `STATE-027-PENDING -> STATE-027-EVALUATING` al iniciar `UC-027-ENV-OUTPUT-JSON`.
- `TR-027-PASS`: `STATE-027-EVALUATING -> STATE-027-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-027-FAIL`: `STATE-027-EVALUATING -> STATE-027-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-027-ENV-OUTPUT-JSON-001` en `BC-OPERATOR-INTERFACE`.
