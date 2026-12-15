---
id: LC-038-SECURITY-SUPPRESSION-AUDIT-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Supresiones Auditadas con Caducidad e Inventario de Excepciones de Seguridad
status: active
subject: TERM-038-SECURITY-SUPPRESSION-AUDIT
states:
  - id: STATE-038-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-038-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-038-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-038-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-038-PASS
    title: Completar Operación Conforme
    from:
      - STATE-038-EVALUATING
    to: STATE-038-COMPLETED
    trigger: se ejecuta la verificación de seguridad
  - id: TR-038-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-038-EVALUATING
    to: STATE-038-FAILED
    trigger: se ejecuta la verificación de seguridad
  - id: TR-038-START
    title: Iniciar Evaluación
    from:
      - STATE-038-PENDING
    to: STATE-038-EVALUATING
    trigger: El actor invoca UC-038-SECURITY-SUPPRESSION-AUDIT
---

## Propósito

Define la máquina de estados determinista para `UC-038-SECURITY-SUPPRESSION-AUDIT` y `FR-038-SECURITY-SUPPRESSION-AUDIT-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-038-COMPLETED` sin satisfacer las invariantes de `FR-038-SECURITY-SUPPRESSION-AUDIT-001`.

## Semántica de Estados

- `STATE-038-PENDING`: estado inicial antes de invocar la operación.
- `STATE-038-EVALUATING`: estado intermedio de validación determinista.
- [STATE-038-COMPLETED -> NOMINAL]
- [STATE-038-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-038-START`: `STATE-038-PENDING -> STATE-038-EVALUATING` al iniciar `UC-038-SECURITY-SUPPRESSION-AUDIT`.
- `TR-038-PASS`: `STATE-038-EVALUATING -> STATE-038-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-038-FAIL`: `STATE-038-EVALUATING -> STATE-038-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-038-SECURITY-SUPPRESSION-AUDIT-001` en `BC-AI-SDLC-GOVERNANCE`.
