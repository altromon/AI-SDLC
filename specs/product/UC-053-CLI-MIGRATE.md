---
id: UC-053-CLI-MIGRATE
type: use-case
title: "Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)"
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-053-CLI-MIGRATE
---

# UC-053-CLI-MIGRATE: Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)

## Resumen

As a ACT-HUMAN-ENGINEER
I want Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El entorno y los artefactos requeridos están disponibles y válidos.

## Flujo Principal

1. El actor invoca el flujo correspondiente.\n2. El sistema valida las reglas deterministas.\n3. El sistema emite el resultado conforme.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-053-EVALUATING -> STATE-053-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-053-CLI-MIGRATE-001`.
