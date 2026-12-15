# language: es
# Source: specs/product/lc-obs-runtime-observability-lifecycle.md
@LC-OBS-RUNTIME-OBSERVABILITY-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Observabilidad Runtime con Logs Estructurados, Trazas y Métricas
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-OBS-EVALUATING | El actor invoca UC-OBS-001 |
      | STATE-OBS-PENDING | se ejecuta UC-OBS-001 con entradas y artefactos conformes |
      | STATE-OBS-PENDING | se ejecuta UC-OBS-001 con una precondición incumplida o violación determinista |
