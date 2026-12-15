---
id: SB-031-FAIL-1-WORKFLOW-AGENT-HANDOFF
type: structured-behaviour
title: Detección de handoff incompleto sin rol recomendado o entregables
status: active
illustrates:
  - UC-031-WORKFLOW-AGENT-HANDOFF
covers-transition:
  lifecycle: LC-031-WORKFLOW-AGENT-HANDOFF-LIFECYCLE
  transition: TR-031-FAIL
given:
  - "un bloque de handoff que omite el rol destinatario o los artefactos producidos"
when: "se valida el handoff frente a la plantilla agent-handoff"
then:
  - "la validación reporta la falta de trazabilidad del handoff"
uses-terms:
  - TERM-031-WORKFLOW-AGENT-HANDOFF
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-031-WORKFLOW-AGENT-HANDOFF` y `FR-031-WORKFLOW-AGENT-HANDOFF-001`.

## Límites

Cubre `TR-031-FAIL` (`STATE-031-EVALUATING -> STATE-031-FAILED`) en `LC-031-WORKFLOW-AGENT-HANDOFF-LIFECYCLE`.
