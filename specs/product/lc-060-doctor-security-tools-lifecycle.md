---
id: LC-060-DOCTOR-SECURITY-TOOLS-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor"
status: active
subject: TERM-060-DOCTOR-SECURITY-TOOLS
states:
  - id: STATE-060-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-060-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-060-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-060-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-060-START
    title: Iniciar Evaluación
    from:
      - STATE-060-PENDING
    to: STATE-060-EVALUATING
    trigger: El actor invoca UC-060-DOCTOR-SECURITY-TOOLS
  - id: TR-060-PASS
    title: Completar Operación Conforme
    from:
      - STATE-060-EVALUATING
    to: STATE-060-COMPLETED
    trigger: "se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con entradas y artefactos conformes"
  - id: TR-060-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-060-EVALUATING
    to: STATE-060-FAILED
    trigger: "se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-060-DOCTOR-SECURITY-TOOLS` y `FR-060-DOCTOR-SECURITY-TOOLS-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-060-COMPLETED` sin satisfacer las invariantes de `FR-060-DOCTOR-SECURITY-TOOLS-001`.

## Semántica de Estados

- `STATE-060-PENDING`: estado inicial antes de invocar la operación.
- `STATE-060-EVALUATING`: estado intermedio de validación determinista.
- [STATE-060-COMPLETED -> NOMINAL]
- [STATE-060-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-060-START`: `STATE-060-PENDING -> STATE-060-EVALUATING` al iniciar `UC-060-DOCTOR-SECURITY-TOOLS`.
- `TR-060-PASS`: `STATE-060-EVALUATING -> STATE-060-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-060-FAIL`: `STATE-060-EVALUATING -> STATE-060-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
