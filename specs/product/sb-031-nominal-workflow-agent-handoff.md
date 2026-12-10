---
id: SB-031-NOMINAL-WORKFLOW-AGENT-HANDOFF
type: structured-behaviour
title: Emisión de bloque de handoff conforme a la plantilla canónica
status: active
illustrates:
  - UC-031-WORKFLOW-AGENT-HANDOFF
covers-transition:
  lifecycle: LC-031-WORKFLOW-AGENT-HANDOFF-LIFECYCLE
  transition: TR-031-PASS
given:
  - "una tarea completada con nivel de autonomía \"HUMAN_REVIEW_PLAN\""
when: "el agente concluye su fase y genera el handoff"
then:
  - "emite el bloque con entregables, rol recomendado y prompt para el siguiente agente"
uses-terms:
  - TERM-031-WORKFLOW-AGENT-HANDOFF
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-031-WORKFLOW-AGENT-HANDOFF` y `FR-031-WORKFLOW-AGENT-HANDOFF-001`.

## Límites

Cubre `TR-031-PASS` (`STATE-031-EVALUATING -> STATE-031-COMPLETED`) en `LC-031-WORKFLOW-AGENT-HANDOFF-LIFECYCLE`.
