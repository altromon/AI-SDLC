# language: es
# Source: specs/product/lc-053-cli-migrate-lifecycle.md
@LC-053-CLI-MIGRATE-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-053-EVALUATING | El actor invoca UC-053-CLI-MIGRATE |
      | STATE-053-PENDING | se ejecuta UC-053-CLI-MIGRATE con entradas y artefactos conformes |
      | STATE-053-PENDING | se ejecuta UC-053-CLI-MIGRATE con una precondición incumplida o violación determinista |
