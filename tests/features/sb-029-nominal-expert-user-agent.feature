# language: es
# Source: specs/product/sb-029-nominal-expert-user-agent.md
@SB-029-NOMINAL-EXPERT-USER-AGENT @automated @regression @UC-029-EXPERT-USER-AGENT
Característica: Generación de informe estructurado de feedback de usuario experto
  Escenario: Generación de informe estructurado de feedback de usuario experto
    Dado una especificación y diseño sometidos a evaluación de usabilidad
    Cuando agent-expert-user emite el informe siguiendo la plantilla canónica
    Entonces el informe separa los hallazgos entre núcleo MVP y banco de ideas de roadmap
