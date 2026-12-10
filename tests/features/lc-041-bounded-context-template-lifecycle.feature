# language: es
# Source: specs/product/lc-041-bounded-context-template-lifecycle.md
@LC-041-BOUNDED-CONTEXT-TEMPLATE-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Plantilla Canónica de Bounded Context para Modelado DDD en Capa de Producto
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-041-EVALUATING | El actor invoca UC-041-BOUNDED-CONTEXT-TEMPLATE |
      | STATE-041-PENDING | se ejecuta la inicialización mediante "initProject" |
      | STATE-041-PENDING | se ejecuta la verificación de integridad de scaffolding |
