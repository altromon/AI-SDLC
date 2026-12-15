# language: es
# Source: specs/product/sb-031-fail-1-workflow-agent-handoff.md
@SB-031-FAIL-1-WORKFLOW-AGENT-HANDOFF @automated @regression @UC-031-WORKFLOW-AGENT-HANDOFF
Característica: Detección de handoff incompleto sin rol recomendado o entregables
  Escenario: Detección de handoff incompleto sin rol recomendado o entregables
    Dado un bloque de handoff que omite el rol destinatario o los artefactos producidos
    Cuando se valida el handoff frente a la plantilla agent-handoff
    Entonces la validación reporta la falta de trazabilidad del handoff
