---
id: SB-029-FAIL-1-EXPERT-USER-AGENT
type: structured-behaviour
title: Rechazo de informe que mezcla hallazgos sin clasificación bimodal
status: active
illustrates:
  - UC-029-EXPERT-USER-AGENT
covers-transition:
  lifecycle: LC-029-EXPERT-USER-AGENT-LIFECYCLE
  transition: TR-029-FAIL
given:
  - "un borrador de informe sin separación entre requisitos MVP y roadmap"
when: "se valida la conformidad con la plantilla user-design-feedback"
then:
  - "la validación detecta la omisión estructural"
uses-terms:
  - TERM-029-EXPERT-USER-AGENT
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-029-EXPERT-USER-AGENT` y `FR-029-EXPERT-USER-AGENT-001`.

## Límites

Cubre `TR-029-FAIL` (`STATE-029-EVALUATING -> STATE-029-FAILED`) en `LC-029-EXPERT-USER-AGENT-LIFECYCLE`.
