---
id: SB-042-FAIL-1-BOUNDED-CONTEXTS-AND-DOCS
type: structured-behaviour
title: Detección de Bounded Context con identificador no conforme a la taxonomía BC
status: active
illustrates:
  - UC-042-BOUNDED-CONTEXTS-AND-DOCS
covers-transition:
  lifecycle: LC-042-BOUNDED-CONTEXTS-AND-DOCS-LIFECYCLE
  transition: TR-042-FAIL
given:
  - "un archivo en \"product/bounded-contexts\" cuyo ID no inicia con \"BC-\""
when: "se ejecuta la verificación de esquemas"
then:
  - "el validador reporta una infracción de esquema por ID inválido"
uses-terms:
  - TERM-042-BOUNDED-CONTEXTS-AND-DOCS
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-042-BOUNDED-CONTEXTS-AND-DOCS` y `FR-042-BOUNDED-CONTEXTS-AND-DOCS-001`.

## Límites

Cubre `TR-042-FAIL` (`STATE-042-EVALUATING -> STATE-042-FAILED`) en `LC-042-BOUNDED-CONTEXTS-AND-DOCS-LIFECYCLE`.
