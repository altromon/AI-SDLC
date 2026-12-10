---
id: UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
type: use-case
title: "Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration"
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
---

# UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS: Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration

## Resumen

As a ACT-HUMAN-ENGINEER
I want Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El entorno y los artefactos requeridos están disponibles y válidos.

## Flujo Principal

1. El actor invoca el flujo correspondiente.\n2. El sistema valida las reglas deterministas.\n3. El sistema emite el resultado conforme.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-080-EVALUATING -> STATE-080-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-001`.
