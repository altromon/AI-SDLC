---
id: FR-033-ARCHITECTURE-TEMPLATES-001
type: functional-requirement
title: Plantillas Canónicas de Arquitectura arc42 y NAF v4
status: active
derived-from:
  - UC-033-ARCHITECTURE-TEMPLATES
verification:
  - scenario-ref: SB-033-NOMINAL-ARCHITECTURE-TEMPLATES
  - scenario-ref: SB-033-FAIL-1-ARCHITECTURE-TEMPLATES
uses-terms:
  - TERM-033-ARCHITECTURE-TEMPLATES
---

## Requisito

El sistema DEBE suministrar en `templates/architecture/` un conjunto integral y determinista de plantillas Markdown para las 12 secciones de la fusión arc42 + NAF v4, incorporando YAML frontmatter con metadatos estructurados para facilitar la trazabilidad bidireccional, el análisis automatizado y la interoperabilidad con agentes de IA y herramientas de gobernanza.

## Justificación

Formaliza `UC-033-ARCHITECTURE-TEMPLATES` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
