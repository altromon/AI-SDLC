---
id: UC-057-SARIF-SAST-INGESTION
type: use-case
title: "Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista"
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-057-SARIF-SAST-INGESTION
---

# UC-057-SARIF-SAST-INGESTION: Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista

## Resumen

As a ACT-HUMAN-ENGINEER
I want Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El entorno y los artefactos requeridos están disponibles y válidos.

## Flujo Principal

1. El actor invoca el flujo correspondiente.\n2. El sistema valida las reglas deterministas.\n3. El sistema emite el resultado conforme.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-057-EVALUATING -> STATE-057-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-057-SARIF-SAST-INGESTION-001`.
