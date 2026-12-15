# language: es
# Source: specs/product/lc-052-cli-doctor-lifecycle.md
@LC-052-CLI-DOCTOR-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Diagnóstico determinista de entorno, herramientas y estado del repositorio (aisdlc doctor)
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-052-EVALUATING | El actor invoca UC-052-CLI-DOCTOR |
      | STATE-052-PENDING | se ejecuta UC-052-CLI-DOCTOR con entradas y artefactos conformes |
      | STATE-052-PENDING | se ejecuta UC-052-CLI-DOCTOR con una precondición incumplida o violación determinista |
