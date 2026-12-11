---
id: LC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Firma Criptográfica con Sigstore/Cosign y Procedencia SLSA en Publicación de Release
status: active
subject: TERM-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
states:
  - id: STATE-040-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-040-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-040-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-040-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-040-PASS
    title: Completar Operación Conforme
    from:
      - STATE-040-EVALUATING
    to: STATE-040-COMPLETED
    trigger: se audita la configuración de permisos y publicación
  - id: TR-040-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-040-EVALUATING
    to: STATE-040-FAILED
    trigger: se ejecuta la auditoría estricta de Supply Chain Security
  - id: TR-040-START
    title: Iniciar Evaluación
    from:
      - STATE-040-PENDING
    to: STATE-040-EVALUATING
    trigger: El actor invoca UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
---

## Propósito

Define la máquina de estados determinista para `UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE` y `FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-040-COMPLETED` sin satisfacer las invariantes de `FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001`.

## Semántica de Estados

- `STATE-040-PENDING`: estado inicial antes de invocar la operación.
- `STATE-040-EVALUATING`: estado intermedio de validación determinista.
- [STATE-040-COMPLETED -> NOMINAL]
- [STATE-040-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-040-START`: `STATE-040-PENDING -> STATE-040-EVALUATING` al iniciar `UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE`.
- `TR-040-PASS`: `STATE-040-EVALUATING -> STATE-040-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-040-FAIL`: `STATE-040-EVALUATING -> STATE-040-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Aplica al flujo gobernado por `FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001` en `BC-AI-SDLC-GOVERNANCE`.
