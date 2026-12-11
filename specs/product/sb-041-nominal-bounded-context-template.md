---
id: SB-041-NOMINAL-BOUNDED-CONTEXT-TEMPLATE
type: structured-behaviour
title: Inicialización de proyecto genera la plantilla de bounded context en templates/product/
status: active
illustrates:
  - UC-041-BOUNDED-CONTEXT-TEMPLATE
covers-transition:
  lifecycle: LC-041-BOUNDED-CONTEXT-TEMPLATE-LIFECYCLE
  transition: TR-041-PASS
given:
  - "un directorio vacío para un nuevo proyecto"
when: "se ejecuta la inicialización mediante \"initProject\""
then:
  - "el archivo \"templates/product/bounded-context.template.md\" existe en el disco"
  - "contiene frontmatter válido con tipo \"bounded-context\" y prefijo \"BC-\""
  - "define secciones para propósito, lenguaje ubicuo, mapeo de contextos y componentes"
uses-terms:
  - TERM-041-BOUNDED-CONTEXT-TEMPLATE
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-041-BOUNDED-CONTEXT-TEMPLATE` y `FR-041-BOUNDED-CONTEXT-TEMPLATE-001`.

## Límites

Cubre `TR-041-PASS` (`STATE-041-EVALUATING -> STATE-041-COMPLETED`) en `LC-041-BOUNDED-CONTEXT-TEMPLATE-LIFECYCLE`.
