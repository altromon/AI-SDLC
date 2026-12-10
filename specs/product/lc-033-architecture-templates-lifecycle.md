---
id: LC-033-ARCHITECTURE-TEMPLATES-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Estandarización de Plantillas de Arquitectura arc42 y NAF v4
status: active
subject: TERM-033-ARCHITECTURE-TEMPLATES
states:
  - id: STATE-033-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-033-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-033-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-033-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-033-PASS
    title: Completar Operación Conforme
    from:
      - STATE-033-EVALUATING
    to: STATE-033-COMPLETED
    trigger: las pruebas automatizadas inspeccionan todas las plantillas de arquitectura
  - id: TR-033-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-033-EVALUATING
    to: STATE-033-FAILED
    trigger: se ejecuta la suite de validación de plantillas
  - id: TR-033-START
    title: Iniciar Evaluación
    from:
      - STATE-033-PENDING
    to: STATE-033-EVALUATING
    trigger: El actor invoca UC-033-ARCHITECTURE-TEMPLATES
---

## Propósito

Define la máquina de estados determinista para `UC-033-ARCHITECTURE-TEMPLATES` y `FR-033-ARCHITECTURE-TEMPLATES-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-033-COMPLETED` sin satisfacer las invariantes de `FR-033-ARCHITECTURE-TEMPLATES-001`.

## Semántica de Estados

- `STATE-033-PENDING`: estado inicial antes de invocar la operación.
- `STATE-033-EVALUATING`: estado intermedio de validación determinista.
- [STATE-033-COMPLETED -> NOMINAL]
- [STATE-033-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-033-START`: `STATE-033-PENDING -> STATE-033-EVALUATING` al iniciar `UC-033-ARCHITECTURE-TEMPLATES`.
- `TR-033-PASS`: `STATE-033-EVALUATING -> STATE-033-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-033-FAIL`: `STATE-033-EVALUATING -> STATE-033-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-033-ARCHITECTURE-TEMPLATES-001` en `BC-AI-SDLC-GOVERNANCE`.
