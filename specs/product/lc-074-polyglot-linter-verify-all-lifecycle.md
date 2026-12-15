---
id: LC-074-POLYGLOT-LINTER-VERIFY-ALL-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Polyglot Native Linter and Compiler Execution in aisdlc verify all"
status: active
subject: TERM-074-POLYGLOT-LINTER-VERIFY-ALL
states:
  - id: STATE-074-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-074-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-074-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-074-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-074-START
    title: Iniciar Evaluación
    from:
      - STATE-074-PENDING
    to: STATE-074-EVALUATING
    trigger: El actor invoca UC-074-POLYGLOT-LINTER-VERIFY-ALL
  - id: TR-074-PASS
    title: Completar Operación Conforme
    from:
      - STATE-074-EVALUATING
    to: STATE-074-COMPLETED
    trigger: "se ejecuta UC-074-POLYGLOT-LINTER-VERIFY-ALL con entradas y artefactos conformes"
  - id: TR-074-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-074-EVALUATING
    to: STATE-074-FAILED
    trigger: "se ejecuta UC-074-POLYGLOT-LINTER-VERIFY-ALL con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-074-POLYGLOT-LINTER-VERIFY-ALL` y `FR-074-POLYGLOT-LINTER-VERIFY-ALL-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-074-COMPLETED` sin satisfacer las invariantes de `FR-074-POLYGLOT-LINTER-VERIFY-ALL-001`.

## Semántica de Estados

- `STATE-074-PENDING`: estado inicial antes de invocar la operación.
- `STATE-074-EVALUATING`: estado intermedio de validación determinista.
- [STATE-074-COMPLETED -> NOMINAL]
- [STATE-074-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-074-START`: `STATE-074-PENDING -> STATE-074-EVALUATING` al iniciar `UC-074-POLYGLOT-LINTER-VERIFY-ALL`.
- `TR-074-PASS`: `STATE-074-EVALUATING -> STATE-074-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-074-FAIL`: `STATE-074-EVALUATING -> STATE-074-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
