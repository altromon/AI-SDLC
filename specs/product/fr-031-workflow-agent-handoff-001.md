---
id: FR-031-WORKFLOW-AGENT-HANDOFF-001
type: functional-requirement
title: Gestión y Emisión de Handoffs de Flujo entre Agentes
status: active
derived-from:
  - UC-031-WORKFLOW-AGENT-HANDOFF
verification:
  - scenario-ref: SB-031-NOMINAL-WORKFLOW-AGENT-HANDOFF
  - scenario-ref: SB-031-FAIL-1-WORKFLOW-AGENT-HANDOFF
uses-terms:
  - TERM-031-WORKFLOW-AGENT-HANDOFF
---

## Requisito

El sistema DEBE proveer herramientas y directivas para que los agentes emitan bloques de handoff interactivos al concluir tareas en niveles de autonomía `>= HUMAN_REVIEW_PLAN`, especificando entregables producidos, rol recomendado y prompt de invocación para el siguiente agente, reservando siempre una ventana explícita de supervisión humana.

## Justificación

Formaliza `UC-031-WORKFLOW-AGENT-HANDOFF` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
