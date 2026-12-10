---
id: UC-060-DOCTOR-SECURITY-TOOLS
type: use-case
title: "Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor"
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-060-DOCTOR-SECURITY-TOOLS
---

# UC-060-DOCTOR-SECURITY-TOOLS: Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor

## Resumen

As a ACT-HUMAN-ENGINEER
I want Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El entorno y los artefactos requeridos están disponibles y válidos.

## Flujo Principal

1. El actor invoca el flujo correspondiente.\n2. El sistema valida las reglas deterministas.\n3. El sistema emite el resultado conforme.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-060-EVALUATING -> STATE-060-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-060-DOCTOR-SECURITY-TOOLS-001`.
