---
id: UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
type: use-case
title: "Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains"
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
---

# UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS: Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains

## Resumen

As a ACT-HUMAN-ENGINEER
I want Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El entorno y los artefactos requeridos están disponibles y válidos.

## Flujo Principal

1. El actor invoca el flujo correspondiente.\n2. El sistema valida las reglas deterministas.\n3. El sistema emite el resultado conforme.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-079-EVALUATING -> STATE-079-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-001`.
