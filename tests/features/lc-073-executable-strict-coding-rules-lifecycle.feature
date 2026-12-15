# language: es
# Source: specs/product/lc-073-executable-strict-coding-rules-lifecycle.md
@LC-073-EXECUTABLE-STRICT-CODING-RULES-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Reglas estrictas de codificación ejecutables y desacopladas por stack
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-073-EVALUATING | El actor invoca UC-073-EXECUTABLE-STRICT-CODING-RULES |
      | STATE-073-PENDING | se ejecuta UC-073-EXECUTABLE-STRICT-CODING-RULES con entradas y artefactos conformes |
      | STATE-073-PENDING | se ejecuta UC-073-EXECUTABLE-STRICT-CODING-RULES con una precondición incumplida o violación determinista |
