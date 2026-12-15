---
id: SB-033-NOMINAL-ARCHITECTURE-TEMPLATES
type: structured-behaviour
title: Disponibilidad y validez de las 12 plantillas arc42 y NAF v4
status: active
illustrates:
  - UC-033-ARCHITECTURE-TEMPLATES
covers-transition:
  lifecycle: LC-033-ARCHITECTURE-TEMPLATES-LIFECYCLE
  transition: TR-033-PASS
given:
  - "el directorio \"templates/architecture/\" del framework"
when: "las pruebas automatizadas inspeccionan todas las plantillas de arquitectura"
then:
  - "existen las plantillas de las secciones 1 a 12 con YAML frontmatter válido"
uses-terms:
  - TERM-033-ARCHITECTURE-TEMPLATES
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-033-ARCHITECTURE-TEMPLATES` y `FR-033-ARCHITECTURE-TEMPLATES-001`.

## Límites

Cubre `TR-033-PASS` (`STATE-033-EVALUATING -> STATE-033-COMPLETED`) en `LC-033-ARCHITECTURE-TEMPLATES-LIFECYCLE`.
