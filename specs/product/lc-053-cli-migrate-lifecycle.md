---
id: LC-053-CLI-MIGRATE-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)"
status: active
subject: TERM-053-CLI-MIGRATE
states:
  - id: STATE-053-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-053-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-053-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-053-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-053-START
    title: Iniciar Evaluación
    from:
      - STATE-053-PENDING
    to: STATE-053-EVALUATING
    trigger: El actor invoca UC-053-CLI-MIGRATE
  - id: TR-053-PASS
    title: Completar Operación Conforme
    from:
      - STATE-053-EVALUATING
    to: STATE-053-COMPLETED
    trigger: "se ejecuta UC-053-CLI-MIGRATE con entradas y artefactos conformes"
  - id: TR-053-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-053-EVALUATING
    to: STATE-053-FAILED
    trigger: "se ejecuta UC-053-CLI-MIGRATE con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-053-CLI-MIGRATE` y `FR-053-CLI-MIGRATE-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-053-COMPLETED` sin satisfacer las invariantes de `FR-053-CLI-MIGRATE-001`.

## Semántica de Estados

- `STATE-053-PENDING`: estado inicial antes de invocar la operación.
- `STATE-053-EVALUATING`: estado intermedio de validación determinista.
- [STATE-053-COMPLETED -> NOMINAL]
- [STATE-053-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-053-START`: `STATE-053-PENDING -> STATE-053-EVALUATING` al iniciar `UC-053-CLI-MIGRATE`.
- `TR-053-PASS`: `STATE-053-EVALUATING -> STATE-053-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-053-FAIL`: `STATE-053-EVALUATING -> STATE-053-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
