# language: es
# Source: specs/product/lc-031-workflow-agent-handoff-lifecycle.md
@LC-031-WORKFLOW-AGENT-HANDOFF-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Handoff de Flujo entre Agentes Especializados
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-031-EVALUATING | El actor invoca UC-031-WORKFLOW-AGENT-HANDOFF |
      | STATE-031-PENDING | el agente concluye su fase y genera el handoff |
      | STATE-031-PENDING | se valida el handoff frente a la plantilla agent-handoff |
