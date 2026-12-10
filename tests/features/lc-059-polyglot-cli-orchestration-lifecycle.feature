# language: es
# Source: specs/product/lc-059-polyglot-cli-orchestration-lifecycle.md
@LC-059-POLYGLOT-CLI-ORCHESTRATION-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Orquestación políglota de CLIs SAST nativos vía SARIF v2.1.0 e instalador interactivo de herramientas
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-059-EVALUATING | El actor invoca UC-059-POLYGLOT-CLI-ORCHESTRATION |
      | STATE-059-PENDING | se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con entradas y artefactos conformes |
      | STATE-059-PENDING | se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con una precondición incumplida o violación determinista |
