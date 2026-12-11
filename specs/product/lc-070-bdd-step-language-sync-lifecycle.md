---
id: LC-070-BDD-STEP-LANGUAGE-SYNC-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature"
status: active
subject: TERM-070-BDD-STEP-LANGUAGE-SYNC
states:
  - id: STATE-070-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-070-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-070-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-070-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-070-START
    title: Iniciar Evaluación
    from:
      - STATE-070-PENDING
    to: STATE-070-EVALUATING
    trigger: El actor invoca UC-070-BDD-STEP-LANGUAGE-SYNC
  - id: TR-070-PASS
    title: Completar Operación Conforme
    from:
      - STATE-070-EVALUATING
    to: STATE-070-COMPLETED
    trigger: "se ejecuta UC-070-BDD-STEP-LANGUAGE-SYNC con entradas y artefactos conformes"
  - id: TR-070-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-070-EVALUATING
    to: STATE-070-FAILED
    trigger: "se ejecuta UC-070-BDD-STEP-LANGUAGE-SYNC con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-070-BDD-STEP-LANGUAGE-SYNC` y `FR-070-BDD-STEP-LANGUAGE-SYNC-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-070-COMPLETED` sin satisfacer las invariantes de `FR-070-BDD-STEP-LANGUAGE-SYNC-001`.

## Semántica de Estados

- `STATE-070-PENDING`: estado inicial antes de invocar la operación.
- `STATE-070-EVALUATING`: estado intermedio de validación determinista.
- [STATE-070-COMPLETED -> NOMINAL]
- [STATE-070-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-070-START`: `STATE-070-PENDING -> STATE-070-EVALUATING` al iniciar `UC-070-BDD-STEP-LANGUAGE-SYNC`.
- `TR-070-PASS`: `STATE-070-EVALUATING -> STATE-070-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-070-FAIL`: `STATE-070-EVALUATING -> STATE-070-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
