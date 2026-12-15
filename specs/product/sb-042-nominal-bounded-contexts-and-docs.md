---
id: SB-042-NOMINAL-BOUNDED-CONTEXTS-AND-DOCS
type: structured-behaviour
title: Los Bounded Contexts activos existen y validan contra su esquema
status: active
illustrates:
  - UC-042-BOUNDED-CONTEXTS-AND-DOCS
covers-transition:
  lifecycle: LC-042-BOUNDED-CONTEXTS-AND-DOCS-LIFECYCLE
  transition: TR-042-PASS
given:
  - "el directorio \"product/bounded-contexts\" en el repositorio"
when: "se validan los archivos \"BC-AI-SDLC-GOVERNANCE.md\", \"BC-OPERATOR-INTERFACE.md\" y \"BC-AGENT-INTERFACE.md\""
then:
  - "todos los artefactos cumplen con \"bounded-context.schema.json\""
  - "declaran sus componentes asociados \"CMP-CORE\", \"CMP-CLI\" y \"CMP-MCP-SERVER\""
uses-terms:
  - TERM-042-BOUNDED-CONTEXTS-AND-DOCS
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-042-BOUNDED-CONTEXTS-AND-DOCS` y `FR-042-BOUNDED-CONTEXTS-AND-DOCS-001`.

## Límites

Cubre `TR-042-PASS` (`STATE-042-EVALUATING -> STATE-042-COMPLETED`) en `LC-042-BOUNDED-CONTEXTS-AND-DOCS-LIFECYCLE`.
