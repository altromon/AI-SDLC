---
id: SB-041-FAIL-1-BOUNDED-CONTEXT-TEMPLATE
type: structured-behaviour
title: Detección de omisión de plantilla de Bounded Context en catálogo de templates
status: active
illustrates:
  - UC-041-BOUNDED-CONTEXT-TEMPLATE
covers-transition:
  lifecycle: LC-041-BOUNDED-CONTEXT-TEMPLATE-LIFECYCLE
  transition: TR-041-FAIL
given:
  - "un catálogo de plantillas donde falta \"templates/product/bounded-context.template.md\""
when: "se ejecuta la verificación de integridad de scaffolding"
then:
  - "la validación reporta la ausencia de la plantilla de Bounded Context"
  - "se marca la conformidad de templates como fallida"
uses-terms:
  - TERM-041-BOUNDED-CONTEXT-TEMPLATE
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-041-BOUNDED-CONTEXT-TEMPLATE` y `FR-041-BOUNDED-CONTEXT-TEMPLATE-001`.

## Límites

Cubre `TR-041-FAIL` (`STATE-041-EVALUATING -> STATE-041-FAILED`) en `LC-041-BOUNDED-CONTEXT-TEMPLATE-LIFECYCLE`.
