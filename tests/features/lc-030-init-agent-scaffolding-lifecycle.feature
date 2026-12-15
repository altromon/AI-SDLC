# language: es
# Source: specs/product/lc-030-init-agent-scaffolding-lifecycle.md
@LC-030-INIT-AGENT-SCAFFOLDING-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Scaffolding de Reglas de Agente en Inicialización de Proyecto
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-030-EVALUATING | El actor invoca UC-030-INIT-AGENT-SCAFFOLDING |
      | STATE-030-PENDING | se ejecuta el comando "aisdlc init" |
      | STATE-030-PENDING | se intenta ejecutar "aisdlc init" sobre dicha ruta |
