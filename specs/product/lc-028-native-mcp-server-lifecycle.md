---
id: LC-028-NATIVE-MCP-SERVER-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Servidor Nativo Model Context Protocol (MCP)
status: active
subject: TERM-028-NATIVE-MCP-SERVER
states:
  - id: STATE-028-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-028-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-028-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-028-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-028-PASS
    title: Completar Operación Conforme
    from:
      - STATE-028-EVALUATING
    to: STATE-028-COMPLETED
    trigger: el cliente solicita "tools/list" e invoca una herramienta de verificación
  - id: TR-028-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-028-EVALUATING
    to: STATE-028-FAILED
    trigger: el cliente MCP invoca una herramienta del servidor
  - id: TR-028-START
    title: Iniciar Evaluación
    from:
      - STATE-028-PENDING
    to: STATE-028-EVALUATING
    trigger: El actor invoca UC-028-NATIVE-MCP-SERVER
---

## Propósito

Define la máquina de estados determinista para `UC-028-NATIVE-MCP-SERVER` y `FR-028-NATIVE-MCP-SERVER-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-028-COMPLETED` sin satisfacer las invariantes de `FR-028-NATIVE-MCP-SERVER-001`.

## Semántica de Estados

- `STATE-028-PENDING`: estado inicial antes de invocar la operación.
- `STATE-028-EVALUATING`: estado intermedio de validación determinista.
- [STATE-028-COMPLETED -> NOMINAL]
- [STATE-028-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-028-START`: `STATE-028-PENDING -> STATE-028-EVALUATING` al iniciar `UC-028-NATIVE-MCP-SERVER`.
- `TR-028-PASS`: `STATE-028-EVALUATING -> STATE-028-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-028-FAIL`: `STATE-028-EVALUATING -> STATE-028-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-028-NATIVE-MCP-SERVER-001` en `BC-AGENT-INTERFACE`.
