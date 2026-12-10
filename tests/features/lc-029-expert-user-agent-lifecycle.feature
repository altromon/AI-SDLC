# language: es
# Source: specs/product/lc-029-expert-user-agent-lifecycle.md
@LC-029-EXPERT-USER-AGENT-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Evaluación de Usabilidad y Feedback por Agente Usuario Experto
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-029-EVALUATING | El actor invoca UC-029-EXPERT-USER-AGENT |
      | STATE-029-PENDING | agent-expert-user emite el informe siguiendo la plantilla canónica |
      | STATE-029-PENDING | se valida la conformidad con la plantilla user-design-feedback |
