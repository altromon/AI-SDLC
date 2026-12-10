# language: es
# Source: specs/product/lc-058-polyglot-pii-logging-lifecycle.md
@LC-058-POLYGLOT-PII-LOGGING-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Inspección políglota de PII-SAST en logs cruzada con DATA-ASSET-* y privacy-policy.yaml
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-058-EVALUATING | El actor invoca UC-058-POLYGLOT-PII-LOGGING |
      | STATE-058-PENDING | se ejecuta UC-058-POLYGLOT-PII-LOGGING con entradas y artefactos conformes |
      | STATE-058-PENDING | se ejecuta UC-058-POLYGLOT-PII-LOGGING con una precondición incumplida o violación determinista |
