---
id: UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
type: use-case
title: "Selección interactiva de perfil de fricción, versionado SemVer por precedencia en aisdlc-increment y bloqueo determinista SDD en guard-branch.cjs"
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
---

# UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD: Selección interactiva de perfil de fricción, versionado SemVer por precedencia en aisdlc-increment y bloqueo determinista SDD en guard-branch.cjs

## Resumen

As a ACT-HUMAN-ENGINEER
I want Selección interactiva de perfil de fricción, versionado SemVer por precedencia en aisdlc-increment y bloqueo determinista SDD en guard-branch.cjs
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El entorno y los artefactos requeridos están disponibles y válidos.

## Flujo Principal

1. El actor invoca el flujo correspondiente.\n2. El sistema valida las reglas deterministas.\n3. El sistema emite el resultado conforme.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-061-EVALUATING -> STATE-061-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001`.
