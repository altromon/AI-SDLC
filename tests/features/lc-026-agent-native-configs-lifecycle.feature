# language: es
# Source: specs/product/lc-026-agent-native-configs-lifecycle.md
@LC-026-AGENT-NATIVE-CONFIGS-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Configuración Nativa y Prevención de Deriva para Agentes
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-026-EVALUATING | El actor invoca UC-026-AGENT-NATIVE-CONFIGS |
      | STATE-026-PENDING | se ejecuta la sincronización de configuraciones nativas de agentes |
      | STATE-026-PENDING | se ejecuta la verificación de deriva de reglas |
