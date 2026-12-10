# language: es
# Source: specs/product/sb-029-fail-1-expert-user-agent.md
@SB-029-FAIL-1-EXPERT-USER-AGENT @automated @regression @UC-029-EXPERT-USER-AGENT
Característica: Rechazo de informe que mezcla hallazgos sin clasificación bimodal
  Escenario: Rechazo de informe que mezcla hallazgos sin clasificación bimodal
    Dado un borrador de informe sin separación entre requisitos MVP y roadmap
    Cuando se valida la conformidad con la plantilla user-design-feedback
    Entonces la validación detecta la omisión estructural
