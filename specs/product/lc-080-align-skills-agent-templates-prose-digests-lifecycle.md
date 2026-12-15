---
id: LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration"
status: active
subject: TERM-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
states:
  - id: STATE-080-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-080-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-080-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-080-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-080-START
    title: Iniciar Evaluación
    from:
      - STATE-080-PENDING
    to: STATE-080-EVALUATING
    trigger: El actor invoca UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
  - id: TR-080-PASS
    title: Completar Operación Conforme
    from:
      - STATE-080-EVALUATING
    to: STATE-080-COMPLETED
    trigger: "se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con entradas y artefactos conformes"
  - id: TR-080-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-080-EVALUATING
    to: STATE-080-FAILED
    trigger: "se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS` y `FR-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-080-COMPLETED` sin satisfacer las invariantes de `FR-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-001`.

## Semántica de Estados

- `STATE-080-PENDING`: estado inicial antes de invocar la operación.
- `STATE-080-EVALUATING`: estado intermedio de validación determinista.
- [STATE-080-COMPLETED -> NOMINAL]
- [STATE-080-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-080-START`: `STATE-080-PENDING -> STATE-080-EVALUATING` al iniciar `UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS`.
- `TR-080-PASS`: `STATE-080-EVALUATING -> STATE-080-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-080-FAIL`: `STATE-080-EVALUATING -> STATE-080-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
