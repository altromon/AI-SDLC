# language: es
# Source: specs/product/lc-037-sdd-integrate-concurrency-lifecycle.md
@LC-037-SDD-INTEGRATE-CONCURRENCY-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Concurrency Control and Exponential Backoff Retries in SDD Merge Integration Workflow
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-037-EVALUATING | El actor invoca UC-037-SDD-INTEGRATE-CONCURRENCY |
      | STATE-037-PENDING | se ejecuta UC-037-SDD-INTEGRATE-CONCURRENCY con entradas y artefactos conformes |
      | STATE-037-PENDING | se ejecuta UC-037-SDD-INTEGRATE-CONCURRENCY con una precondición incumplida o violación determinista |
