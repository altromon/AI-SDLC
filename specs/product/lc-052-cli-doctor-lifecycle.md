---
id: LC-052-CLI-DOCTOR-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Diagnóstico determinista de entorno, herramientas y estado del repositorio (aisdlc doctor)"
status: active
subject: TERM-052-CLI-DOCTOR
states:
  - id: STATE-052-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-052-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-052-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-052-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-052-START
    title: Iniciar Evaluación
    from:
      - STATE-052-PENDING
    to: STATE-052-EVALUATING
    trigger: El actor invoca UC-052-CLI-DOCTOR
  - id: TR-052-PASS
    title: Completar Operación Conforme
    from:
      - STATE-052-EVALUATING
    to: STATE-052-COMPLETED
    trigger: "se ejecuta UC-052-CLI-DOCTOR con entradas y artefactos conformes"
  - id: TR-052-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-052-EVALUATING
    to: STATE-052-FAILED
    trigger: "se ejecuta UC-052-CLI-DOCTOR con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-052-CLI-DOCTOR` y `FR-052-CLI-DOCTOR-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-052-COMPLETED` sin satisfacer las invariantes de `FR-052-CLI-DOCTOR-001`.

## Semántica de Estados

- `STATE-052-PENDING`: estado inicial antes de invocar la operación.
- `STATE-052-EVALUATING`: estado intermedio de validación determinista.
- [STATE-052-COMPLETED -> NOMINAL]
- [STATE-052-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-052-START`: `STATE-052-PENDING -> STATE-052-EVALUATING` al iniciar `UC-052-CLI-DOCTOR`.
- `TR-052-PASS`: `STATE-052-EVALUATING -> STATE-052-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-052-FAIL`: `STATE-052-EVALUATING -> STATE-052-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
