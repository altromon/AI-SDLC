# language: es
# Source: specs/product/lc-057-sarif-sast-ingestion-lifecycle.md
@LC-057-SARIF-SAST-INGESTION-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-057-EVALUATING | El actor invoca UC-057-SARIF-SAST-INGESTION |
      | STATE-057-PENDING | se ejecuta UC-057-SARIF-SAST-INGESTION con entradas y artefactos conformes |
      | STATE-057-PENDING | se ejecuta UC-057-SARIF-SAST-INGESTION con una precondición incumplida o violación determinista |
