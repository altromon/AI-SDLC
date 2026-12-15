# language: es
# Source: specs/product/lc-033-architecture-templates-lifecycle.md
@LC-033-ARCHITECTURE-TEMPLATES-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Estandarización de Plantillas de Arquitectura arc42 y NAF v4
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-033-EVALUATING | El actor invoca UC-033-ARCHITECTURE-TEMPLATES |
      | STATE-033-PENDING | las pruebas automatizadas inspeccionan todas las plantillas de arquitectura |
      | STATE-033-PENDING | se ejecuta la suite de validación de plantillas |
