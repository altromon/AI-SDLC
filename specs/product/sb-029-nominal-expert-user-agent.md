---
id: SB-029-NOMINAL-EXPERT-USER-AGENT
type: structured-behaviour
title: Generación de informe estructurado de feedback de usuario experto
status: active
illustrates:
  - UC-029-EXPERT-USER-AGENT
covers-transition:
  lifecycle: LC-029-EXPERT-USER-AGENT-LIFECYCLE
  transition: TR-029-PASS
given:
  - "una especificación y diseño sometidos a evaluación de usabilidad"
when: "agent-expert-user emite el informe siguiendo la plantilla canónica"
then:
  - "el informe separa los hallazgos entre núcleo MVP y banco de ideas de roadmap"
uses-terms:
  - TERM-029-EXPERT-USER-AGENT
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-029-EXPERT-USER-AGENT` y `FR-029-EXPERT-USER-AGENT-001`.

## Límites

Cubre `TR-029-PASS` (`STATE-029-EVALUATING -> STATE-029-COMPLETED`) en `LC-029-EXPERT-USER-AGENT-LIFECYCLE`.
