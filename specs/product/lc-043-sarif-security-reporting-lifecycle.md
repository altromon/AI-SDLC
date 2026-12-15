---
id: LC-043-SARIF-SECURITY-REPORTING-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Generación de Reportes de Seguridad SAST y Secretos en Estándar OASIS SARIF 2.1.0
status: active
subject: TERM-043-SARIF-SECURITY-REPORTING
states:
  - id: STATE-043-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-043-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-043-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-043-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-043-PASS
    title: Completar Operación Conforme
    from:
      - STATE-043-EVALUATING
    to: STATE-043-COMPLETED
    trigger: se genera el reporte de seguridad en formato SARIF
  - id: TR-043-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-043-EVALUATING
    to: STATE-043-FAILED
    trigger: se serializa el hallazgo a formato SARIF
  - id: TR-043-START
    title: Iniciar Evaluación
    from:
      - STATE-043-PENDING
    to: STATE-043-EVALUATING
    trigger: El actor invoca UC-043-SARIF-SECURITY-REPORTING
---

## Propósito

Define la máquina de estados determinista para `UC-043-SARIF-SECURITY-REPORTING` y `FR-043-SARIF-SECURITY-REPORTING-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-043-COMPLETED` sin satisfacer las invariantes de `FR-043-SARIF-SECURITY-REPORTING-001`.

## Semántica de Estados

- `STATE-043-PENDING`: estado inicial antes de invocar la operación.
- `STATE-043-EVALUATING`: estado intermedio de validación determinista.
- [STATE-043-COMPLETED -> NOMINAL]
- [STATE-043-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-043-START`: `STATE-043-PENDING -> STATE-043-EVALUATING` al iniciar `UC-043-SARIF-SECURITY-REPORTING`.
- `TR-043-PASS`: `STATE-043-EVALUATING -> STATE-043-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-043-FAIL`: `STATE-043-EVALUATING -> STATE-043-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-043-SARIF-SECURITY-REPORTING-001` en `BC-AI-SDLC-GOVERNANCE`.
