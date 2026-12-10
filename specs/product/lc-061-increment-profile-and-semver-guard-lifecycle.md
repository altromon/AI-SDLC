---
id: LC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-LIFECYCLE
type: domain-lifecycle
title: "Ciclo de Vida de Selección interactiva de perfil de fricción, versionado SemVer por precedencia en aisdlc-increment y bloqueo determinista SDD en guard-branch.cjs"
status: active
subject: TERM-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
states:
  - id: STATE-061-PENDING
    title: Pendiente de Evaluación
    initial: true
  - id: STATE-061-EVALUATING
    title: Evaluando Reglas y Contrato
  - id: STATE-061-COMPLETED
    title: Completado Conforme
    terminal: true
  - id: STATE-061-FAILED
    title: Rechazado por Violación Determinista
    terminal: true
transitions:
  - id: TR-061-START
    title: Iniciar Evaluación
    from:
      - STATE-061-PENDING
    to: STATE-061-EVALUATING
    trigger: El actor invoca UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
  - id: TR-061-PASS
    title: Completar Operación Conforme
    from:
      - STATE-061-EVALUATING
    to: STATE-061-COMPLETED
    trigger: "se ejecuta UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD con entradas y artefactos conformes"
  - id: TR-061-FAIL
    title: Rechazar por Condición de Fallo
    from:
      - STATE-061-EVALUATING
    to: STATE-061-FAILED
    trigger: "se ejecuta UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD con una precondición incumplida o violación determinista"
---

## Propósito

Define la máquina de estados determinista para `UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD` y `FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001`.

## Invariantes

Ninguna ejecución alcanza `STATE-061-COMPLETED` sin satisfacer las invariantes de `FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001`.

## Semántica de Estados

- `STATE-061-PENDING`: estado inicial antes de invocar la operación.
- `STATE-061-EVALUATING`: estado intermedio de validación determinista.
- [STATE-061-COMPLETED -> NOMINAL]
- [STATE-061-FAILED -> FAIL]

## Semántica de Transiciones

- `TR-061-START`: `STATE-061-PENDING -> STATE-061-EVALUATING` al iniciar `UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD`.
- `TR-061-PASS`: `STATE-061-EVALUATING -> STATE-061-COMPLETED` cuando se cumplen los criterios nominales.
- `TR-061-FAIL`: `STATE-061-EVALUATING -> STATE-061-FAILED` cuando se detecta una violación o precondición incumplida.

## Límites

Gobierna exclusivamente las transiciones deterministas declaradas en el frontmatter de este artefacto.
