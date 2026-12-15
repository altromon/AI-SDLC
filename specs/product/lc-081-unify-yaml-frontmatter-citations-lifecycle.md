---
id: LC-081-UNIFY-YAML-FRONTMATTER-CITATIONS-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Unify Upstream Cryptographic Citations into YAML Frontmatter"
status: active
subject: TERM-081-UNIFY-YAML-FRONTMATTER-CITATIONS
states:
  - id: STATE-081-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-081-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-081-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-081-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-081-START
    title: Iniciar Evaluación
    from:
      - STATE-081-PENDING
    to: STATE-081-EVALUATING
    trigger: El actor invoca UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS
  - id: TR-081-PASS
    title: Completar Operación Conforme
    from:
      - STATE-081-EVALUATING
    to: STATE-081-COMPLETED
    trigger: "se ejecuta UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS con entradas y artefactos conformes"
  - id: TR-081-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-081-EVALUATING
    to: STATE-081-FAILED
    trigger: "se ejecuta UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS` y `FR-081-UNIFY-YAML-FRONTMATTER-CITATIONS-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-081-COMPLETED` sin satisfacer las invariantes de `FR-081-UNIFY-YAML-FRONTMATTER-CITATIONS-001`.

## Semántica de Estados

- `STATE-081-PENDING`: estado inicial antes de invocar la operación.
- `STATE-081-EVALUATING`: estado intermedio de validación determinista.
- [STATE-081-COMPLETED -> NOMINAL]
- [STATE-081-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-081-START`: `STATE-081-PENDING -> STATE-081-EVALUATING` al iniciar `UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS`.
- `TR-081-PASS`: `STATE-081-EVALUATING -> STATE-081-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-081-FAIL`: `STATE-081-EVALUATING -> STATE-081-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
