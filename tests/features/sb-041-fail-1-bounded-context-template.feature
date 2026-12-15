# language: es
# Source: specs/product/sb-041-fail-1-bounded-context-template.md
@SB-041-FAIL-1-BOUNDED-CONTEXT-TEMPLATE @automated @regression @UC-041-BOUNDED-CONTEXT-TEMPLATE
Característica: Detección de omisión de plantilla de Bounded Context en catálogo de templates
  Escenario: Detección de omisión de plantilla de Bounded Context en catálogo de templates
    Dado un catálogo de plantillas donde falta "templates/product/bounded-context.template.md"
    Cuando se ejecuta la verificación de integridad de scaffolding
    Entonces la validación reporta la ausencia de la plantilla de Bounded Context
    Y se marca la conformidad de templates como fallida
