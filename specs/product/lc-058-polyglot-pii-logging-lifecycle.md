---
id: LC-058-POLYGLOT-PII-LOGGING-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Inspección políglota de PII-SAST en logs cruzada con DATA-ASSET-* y privacy-policy.yaml"
status: active
subject: TERM-058-POLYGLOT-PII-LOGGING
states:
  - id: STATE-058-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-058-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-058-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-058-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-058-START
    title: Iniciar Evaluación
    from:
      - STATE-058-PENDING
    to: STATE-058-EVALUATING
    trigger: El actor invoca UC-058-POLYGLOT-PII-LOGGING
  - id: TR-058-PASS
    title: Completar Operación Conforme
    from:
      - STATE-058-EVALUATING
    to: STATE-058-COMPLETED
    trigger: "se ejecuta UC-058-POLYGLOT-PII-LOGGING con entradas y artefactos conformes"
  - id: TR-058-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-058-EVALUATING
    to: STATE-058-FAILED
    trigger: "se ejecuta UC-058-POLYGLOT-PII-LOGGING con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-058-POLYGLOT-PII-LOGGING` y `FR-058-POLYGLOT-PII-LOGGING-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-058-COMPLETED` sin satisfacer las invariantes de `FR-058-POLYGLOT-PII-LOGGING-001`.

## Semántica de Estados

- `STATE-058-PENDING`: estado inicial antes de invocar la operación.
- `STATE-058-EVALUATING`: estado intermedio de validación determinista.
- [STATE-058-COMPLETED -> NOMINAL]
- [STATE-058-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-058-START`: `STATE-058-PENDING -> STATE-058-EVALUATING` al iniciar `UC-058-POLYGLOT-PII-LOGGING`.
- `TR-058-PASS`: `STATE-058-EVALUATING -> STATE-058-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-058-FAIL`: `STATE-058-EVALUATING -> STATE-058-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
