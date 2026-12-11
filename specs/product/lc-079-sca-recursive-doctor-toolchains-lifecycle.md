---
id: LC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains"
status: active
subject: TERM-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
states:
  - id: STATE-079-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-079-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-079-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-079-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-079-START
    title: Iniciar Evaluación
    from:
      - STATE-079-PENDING
    to: STATE-079-EVALUATING
    trigger: El actor invoca UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
  - id: TR-079-PASS
    title: Completar Operación Conforme
    from:
      - STATE-079-EVALUATING
    to: STATE-079-COMPLETED
    trigger: "se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con entradas y artefactos conformes"
  - id: TR-079-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-079-EVALUATING
    to: STATE-079-FAILED
    trigger: "se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS` y `FR-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-079-COMPLETED` sin satisfacer las invariantes de `FR-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-001`.

## Semántica de Estados

- `STATE-079-PENDING`: estado inicial antes de invocar la operación.
- `STATE-079-EVALUATING`: estado intermedio de validación determinista.
- [STATE-079-COMPLETED -> NOMINAL]
- [STATE-079-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-079-START`: `STATE-079-PENDING -> STATE-079-EVALUATING` al iniciar `UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS`.
- `TR-079-PASS`: `STATE-079-EVALUATING -> STATE-079-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-079-FAIL`: `STATE-079-EVALUATING -> STATE-079-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
