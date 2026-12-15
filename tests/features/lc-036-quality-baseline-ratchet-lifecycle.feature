# language: es
# Source: specs/product/lc-036-quality-baseline-ratchet-lifecycle.md
@LC-036-QUALITY-BASELINE-RATCHET-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Mecanismo de Baseline y Modo Trinquete en Quality Gate para Código Heredado
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-036-EVALUATING | El actor invoca UC-036-QUALITY-BASELINE-RATCHET |
      | STATE-036-PENDING | se ejecuta "aisdlc verify quality" en modo ratchet |
      | STATE-036-PENDING | se modifica la función incrementando su complejidad a 15 |
