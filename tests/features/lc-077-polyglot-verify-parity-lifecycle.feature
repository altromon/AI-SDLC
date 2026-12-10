# language: es
# Source: specs/product/lc-077-polyglot-verify-parity-lifecycle.md
@LC-077-POLYGLOT-VERIFY-PARITY-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Polyglot Parity for Traceability, Quality Gate, and Test Discovery Verifiers
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-077-EVALUATING | El actor invoca UC-077-POLYGLOT-VERIFY-PARITY |
      | STATE-077-PENDING | se ejecuta UC-077-POLYGLOT-VERIFY-PARITY con entradas y artefactos conformes |
      | STATE-077-PENDING | se ejecuta UC-077-POLYGLOT-VERIFY-PARITY con una precondición incumplida o violación determinista |
