---
id: UC-033-ARCHITECTURE-TEMPLATES
type: use-case
title: Estandarización de Plantillas de Arquitectura arc42 y NAF v4
status: active
primary-actor: ACT-TECH-LEAD
supporting-actors:
  - ACT-AI-AGENT
  - ACT-HUMAN-ENGINEER
uses-terms:
  - TERM-033-ARCHITECTURE-TEMPLATES
---

# UC-033-ARCHITECTURE-TEMPLATES: Estandarización de Plantillas de Arquitectura arc42 y NAF v4

## Resumen

As a ACT-TECH-LEAD
I want Proporcionar a arquitectos de software, desarrolladores y agentes de IA un catálogo exhaustivo y modular de plantillas Markdown con YAML frontmatter estructurado para cada una de las 12 secciones del estándar combinado arc42 + NAF v4, garantizando rigor metodológico, trazabilidad determinista y consistencia arquitectónica en todos los proyectos gestionados bajo AI-SDLC.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El repositorio está gobernado bajo las especificaciones de AI-SDLC definidas en `process/05_architecture_arc42_nafv4.md`.

## Flujo Principal

1. El arquitecto o agente de IA inicializa o documenta la arquitectura del sistema.
2. Selecciona la plantilla correspondiente a la sección requerida dentro de `templates/architecture/`.
3. Instancia el documento conservando el encabezado YAML frontmatter con metadatos estructurados (`id`, `type`, `version`, citas cruzadas `QR-*`, `CON-*`, `OIE-*`, `CMP-*`, etc.).
4. El motor de validación de esquemas y trazabilidad 360° verifica que los artefactos instanciados mantengan consistencia bidireccional entre producto, arquitectura y pruebas.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-033-EVALUATING -> STATE-033-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-033-ARCHITECTURE-TEMPLATES-001`.
