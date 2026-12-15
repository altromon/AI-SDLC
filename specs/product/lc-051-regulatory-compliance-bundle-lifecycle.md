---
id: LC-051-REGULATORY-COMPLIANCE-BUNDLE-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)"
status: active
subject: TERM-051-REGULATORY-COMPLIANCE-BUNDLE
states:
  - id: STATE-051-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-051-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-051-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-051-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-051-START
    title: Iniciar Evaluación
    from:
      - STATE-051-PENDING
    to: STATE-051-EVALUATING
    trigger: El actor invoca UC-051-REGULATORY-COMPLIANCE-BUNDLE
  - id: TR-051-PASS
    title: Completar Operación Conforme
    from:
      - STATE-051-EVALUATING
    to: STATE-051-COMPLETED
    trigger: "se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con entradas y artefactos conformes"
  - id: TR-051-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-051-EVALUATING
    to: STATE-051-FAILED
    trigger: "se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-051-REGULATORY-COMPLIANCE-BUNDLE` y `FR-051-REGULATORY-COMPLIANCE-BUNDLE-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-051-COMPLETED` sin satisfacer las invariantes de `FR-051-REGULATORY-COMPLIANCE-BUNDLE-001`.

## Semántica de Estados

- `STATE-051-PENDING`: estado inicial antes de invocar la operación.
- `STATE-051-EVALUATING`: estado intermedio de validación determinista.
- [STATE-051-COMPLETED -> NOMINAL]
- [STATE-051-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-051-START`: `STATE-051-PENDING -> STATE-051-EVALUATING` al iniciar `UC-051-REGULATORY-COMPLIANCE-BUNDLE`.
- `TR-051-PASS`: `STATE-051-EVALUATING -> STATE-051-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-051-FAIL`: `STATE-051-EVALUATING -> STATE-051-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
