---
id: UC-070-BDD-STEP-LANGUAGE-SYNC
type: use-case
title: "Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature"
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-070-BDD-STEP-LANGUAGE-SYNC
---

# UC-070-BDD-STEP-LANGUAGE-SYNC: Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature

## Resumen

As a ACT-HUMAN-ENGINEER
I want Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El entorno y los artefactos requeridos están disponibles y válidos.

## Flujo Principal

1. El actor invoca el flujo correspondiente.\n2. El sistema valida las reglas deterministas.\n3. El sistema emite el resultado conforme.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-070-EVALUATING -> STATE-070-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-070-BDD-STEP-LANGUAGE-SYNC-001`.
