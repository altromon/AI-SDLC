---
id: UC-031-WORKFLOW-AGENT-HANDOFF
type: use-case
title: Handoff de Flujo entre Agentes Especializados
status: active
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
uses-terms:
  - TERM-031-WORKFLOW-AGENT-HANDOFF
---

# UC-031-WORKFLOW-AGENT-HANDOFF: Handoff de Flujo entre Agentes Especializados

## Resumen

As a ACT-AI-AGENT
I want Permitir a los agentes especializados transferir contexto de forma estructurada al finalizar una etapa, emitiendo un bloque formal de handoff con entregables producidos, rol recomendado siguiente y prompt de invocación, manteniendo una ventana explícita para la acción humana.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` Un agente finaliza su tarea en un nivel de autonomía con supervisión humana (`>= HUMAN_REVIEW_PLAN`).

## Flujo Principal

1. El agente completa los entregables de su rol asignado.
2. El agente emite el bloque canónico de handoff y se detiene inmediatamente.
3. El usuario humano puede revisar, ajustar manualmente o delegar en el siguiente agente sugerido.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-031-EVALUATING -> STATE-031-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-031-WORKFLOW-AGENT-HANDOFF-001`.
