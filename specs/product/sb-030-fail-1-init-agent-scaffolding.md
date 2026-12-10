---
id: SB-030-FAIL-1-INIT-AGENT-SCAFFOLDING
type: structured-behaviour
title: Protección ante ruta de destino inválida o inexistente con fallo controlado
status: active
illustrates:
  - UC-030-INIT-AGENT-SCAFFOLDING
covers-transition:
  lifecycle: LC-030-INIT-AGENT-SCAFFOLDING-LIFECYCLE
  transition: TR-030-FAIL
given:
  - "una ruta destino inaccesible o bloqueada por confinamiento"
when: "se intenta ejecutar \"aisdlc init\" sobre dicha ruta"
then:
  - "el comando aborta de forma controlada informando el error sin corrupción parcial"
uses-terms:
  - TERM-030-INIT-AGENT-SCAFFOLDING
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-030-INIT-AGENT-SCAFFOLDING` y `FR-030-INIT-AGENT-SCAFFOLDING-001`.

## Límites

Cubre `TR-030-FAIL` (`STATE-030-EVALUATING -> STATE-030-FAILED`) en `LC-030-INIT-AGENT-SCAFFOLDING-LIFECYCLE`.
