# language: es
# Source: specs/product/sb-031-nominal-workflow-agent-handoff.md
@SB-031-NOMINAL-WORKFLOW-AGENT-HANDOFF @automated @regression @UC-031-WORKFLOW-AGENT-HANDOFF
Característica: Emisión de bloque de handoff conforme a la plantilla canónica
  Escenario: Emisión de bloque de handoff conforme a la plantilla canónica
    Dado una tarea completada con nivel de autonomía "HUMAN_REVIEW_PLAN"
    Cuando el agente concluye su fase y genera el handoff
    Entonces emite el bloque con entregables, rol recomendado y prompt para el siguiente agente
