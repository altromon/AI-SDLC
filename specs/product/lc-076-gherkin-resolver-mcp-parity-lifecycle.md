---
id: LC-076-GHERKIN-RESOLVER-MCP-PARITY-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Gherkin Resolver Hardening and MCP Tool Parity for BDD Sync Verification"
status: active
subject: TERM-076-GHERKIN-RESOLVER-MCP-PARITY
states:
  - id: STATE-076-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-076-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-076-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-076-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-076-START
    title: Iniciar Evaluación
    from:
      - STATE-076-PENDING
    to: STATE-076-EVALUATING
    trigger: El actor invoca UC-076-GHERKIN-RESOLVER-MCP-PARITY
  - id: TR-076-PASS
    title: Completar Operación Conforme
    from:
      - STATE-076-EVALUATING
    to: STATE-076-COMPLETED
    trigger: "se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con entradas y artefactos conformes"
  - id: TR-076-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-076-EVALUATING
    to: STATE-076-FAILED
    trigger: "se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-076-GHERKIN-RESOLVER-MCP-PARITY` y `FR-076-GHERKIN-RESOLVER-MCP-PARITY-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-076-COMPLETED` sin satisfacer las invariantes de `FR-076-GHERKIN-RESOLVER-MCP-PARITY-001`.

## Semántica de Estados

- `STATE-076-PENDING`: estado inicial antes de invocar la operación.
- `STATE-076-EVALUATING`: estado intermedio de validación determinista.
- [STATE-076-COMPLETED -> NOMINAL]
- [STATE-076-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-076-START`: `STATE-076-PENDING -> STATE-076-EVALUATING` al iniciar `UC-076-GHERKIN-RESOLVER-MCP-PARITY`.
- `TR-076-PASS`: `STATE-076-EVALUATING -> STATE-076-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-076-FAIL`: `STATE-076-EVALUATING -> STATE-076-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
