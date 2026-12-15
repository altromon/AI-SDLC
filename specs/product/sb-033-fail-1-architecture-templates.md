---
id: SB-033-FAIL-1-ARCHITECTURE-TEMPLATES
type: structured-behaviour
title: Detección de plantilla faltante o con frontmatter YAML inválido
status: active
illustrates:
  - UC-033-ARCHITECTURE-TEMPLATES
covers-transition:
  lifecycle: LC-033-ARCHITECTURE-TEMPLATES-LIFECYCLE
  transition: TR-033-FAIL
given:
  - "una plantilla de arquitectura ausente o con cabecera YAML malformada"
when: "se ejecuta la suite de validación de plantillas"
then:
  - "la prueba falla identificando la plantilla no conforme"
uses-terms:
  - TERM-033-ARCHITECTURE-TEMPLATES
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-033-ARCHITECTURE-TEMPLATES` y `FR-033-ARCHITECTURE-TEMPLATES-001`.

## Límites

Cubre `TR-033-FAIL` (`STATE-033-EVALUATING -> STATE-033-FAILED`) en `LC-033-ARCHITECTURE-TEMPLATES-LIFECYCLE`.
