# language: es
# Source: specs/product/lc-074-polyglot-linter-verify-all-lifecycle.md
@LC-074-POLYGLOT-LINTER-VERIFY-ALL-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Polyglot Native Linter and Compiler Execution in aisdlc verify all
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-074-EVALUATING | El actor invoca UC-074-POLYGLOT-LINTER-VERIFY-ALL |
      | STATE-074-PENDING | se ejecuta UC-074-POLYGLOT-LINTER-VERIFY-ALL con entradas y artefactos conformes |
      | STATE-074-PENDING | se ejecuta UC-074-POLYGLOT-LINTER-VERIFY-ALL con una precondición incumplida o violación determinista |
