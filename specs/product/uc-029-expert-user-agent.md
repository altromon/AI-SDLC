---
id: UC-029-EXPERT-USER-AGENT
type: use-case
title: Evaluación de Usabilidad y Feedback por Agente Usuario Experto
status: active
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-PRODUCT-OWNER
uses-terms:
  - TERM-029-EXPERT-USER-AGENT
---

# UC-029-EXPERT-USER-AGENT: Evaluación de Usabilidad y Feedback por Agente Usuario Experto

## Resumen

As a ACT-AI-AGENT
I want Evaluar especificaciones y diseños de interfaz desde la perspectiva del operador final mediante el rol especializado `agent-expert-user`, contrastando usabilidad en condiciones de estrés y clasificando sugerencias en núcleo MVP estricto o banco de ideas de roadmap.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` Existen especificaciones de producto (`FR-*`, `UC-*`, `design.md`) en estado draft o para revisión.

## Flujo Principal

1. Se invoca el agente con el rol `agent-expert-user`.
2. El agente analiza la documentación y genera un reporte de evaluación en formato estructurado.
3. El reporte se deposita en el espacio de trabajo del cambio para revisión del Product Owner.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-029-EVALUATING -> STATE-029-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-029-EXPERT-USER-AGENT-001`.
