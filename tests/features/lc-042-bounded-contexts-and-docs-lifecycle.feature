# language: es
# Source: specs/product/lc-042-bounded-contexts-and-docs-lifecycle.md
@LC-042-BOUNDED-CONTEXTS-AND-DOCS-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Instanciación de Bounded Contexts Activos y Actualización de Documentación
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-042-EVALUATING | El actor invoca UC-042-BOUNDED-CONTEXTS-AND-DOCS |
      | STATE-042-PENDING | se ejecuta la verificación de esquemas |
      | STATE-042-PENDING | se validan los archivos "BC-AI-SDLC-GOVERNANCE.md", "BC-OPERATOR-INTERFACE.md" y "BC-AGENT-INTERFACE.md" |
