# language: es
# Source: specs/product/lc-078-inspector-code-graph-lifecycle.md
@LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Element Inspector Integration with CodeGraphService for Code-Level Traceability
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-078-EVALUATING | El actor invoca UC-078-INSPECTOR-CODE-GRAPH |
      | STATE-078-PENDING | se ejecuta UC-078-INSPECTOR-CODE-GRAPH con entradas y artefactos conformes |
      | STATE-078-PENDING | se ejecuta UC-078-INSPECTOR-CODE-GRAPH con una precondición incumplida o violación determinista |
