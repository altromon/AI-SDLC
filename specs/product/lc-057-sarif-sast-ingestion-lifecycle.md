---
id: LC-057-SARIF-SAST-INGESTION-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista"
status: active
subject: TERM-057-SARIF-SAST-INGESTION
states:
  - id: STATE-057-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-057-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-057-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-057-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-057-START
    title: Iniciar Evaluación
    from:
      - STATE-057-PENDING
    to: STATE-057-EVALUATING
    trigger: El actor invoca UC-057-SARIF-SAST-INGESTION
  - id: TR-057-PASS
    title: Completar Operación Conforme
    from:
      - STATE-057-EVALUATING
    to: STATE-057-COMPLETED
    trigger: "se ejecuta UC-057-SARIF-SAST-INGESTION con entradas y artefactos conformes"
  - id: TR-057-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-057-EVALUATING
    to: STATE-057-FAILED
    trigger: "se ejecuta UC-057-SARIF-SAST-INGESTION con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-057-SARIF-SAST-INGESTION` y `FR-057-SARIF-SAST-INGESTION-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-057-COMPLETED` sin satisfacer las invariantes de `FR-057-SARIF-SAST-INGESTION-001`.

## Semántica de Estados

- `STATE-057-PENDING`: estado inicial antes de invocar la operación.
- `STATE-057-EVALUATING`: estado intermedio de validación determinista.
- [STATE-057-COMPLETED -> NOMINAL]
- [STATE-057-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-057-START`: `STATE-057-PENDING -> STATE-057-EVALUATING` al iniciar `UC-057-SARIF-SAST-INGESTION`.
- `TR-057-PASS`: `STATE-057-EVALUATING -> STATE-057-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-057-FAIL`: `STATE-057-EVALUATING -> STATE-057-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
