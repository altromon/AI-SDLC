---
id: UC-051-REGULATORY-COMPLIANCE-BUNDLE
type: use-case
title: "Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)"
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-051-REGULATORY-COMPLIANCE-BUNDLE
---

# UC-051-REGULATORY-COMPLIANCE-BUNDLE: Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)

## Resumen

As a ACT-HUMAN-ENGINEER
I want Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El entorno y los artefactos requeridos están disponibles y válidos.

## Flujo Principal

1. El actor invoca el flujo correspondiente.\n2. El sistema valida las reglas deterministas.\n3. El sistema emite el resultado conforme.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-051-EVALUATING -> STATE-051-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-051-REGULATORY-COMPLIANCE-BUNDLE-001`.
