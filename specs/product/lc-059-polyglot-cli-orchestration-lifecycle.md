---
id: LC-059-POLYGLOT-CLI-ORCHESTRATION-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Orquestación políglota de CLIs SAST nativos vía SARIF v2.1.0 e instalador interactivo de herramientas"
status: active
subject: TERM-059-POLYGLOT-CLI-ORCHESTRATION
states:
  - id: STATE-059-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-059-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-059-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-059-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-059-START
    title: Iniciar Evaluación
    from:
      - STATE-059-PENDING
    to: STATE-059-EVALUATING
    trigger: El actor invoca UC-059-POLYGLOT-CLI-ORCHESTRATION
  - id: TR-059-PASS
    title: Completar Operación Conforme
    from:
      - STATE-059-EVALUATING
    to: STATE-059-COMPLETED
    trigger: "se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con entradas y artefactos conformes"
  - id: TR-059-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-059-EVALUATING
    to: STATE-059-FAILED
    trigger: "se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-059-POLYGLOT-CLI-ORCHESTRATION` y `FR-059-POLYGLOT-CLI-ORCHESTRATION-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-059-COMPLETED` sin satisfacer las invariantes de `FR-059-POLYGLOT-CLI-ORCHESTRATION-001`.

## Semántica de Estados

- `STATE-059-PENDING`: estado inicial antes de invocar la operación.
- `STATE-059-EVALUATING`: estado intermedio de validación determinista.
- [STATE-059-COMPLETED -> NOMINAL]
- [STATE-059-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-059-START`: `STATE-059-PENDING -> STATE-059-EVALUATING` al iniciar `UC-059-POLYGLOT-CLI-ORCHESTRATION`.
- `TR-059-PASS`: `STATE-059-EVALUATING -> STATE-059-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-059-FAIL`: `STATE-059-EVALUATING -> STATE-059-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
