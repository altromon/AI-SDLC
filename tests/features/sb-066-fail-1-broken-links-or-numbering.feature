# language: es
# Source: specs/product/sb-066-fail-1-broken-links-or-numbering.md
@SB-066-FAIL-1-BROKEN-LINKS-OR-NUMBERING @automated @regression @UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Rechazo de enlaces rotos en skills o numeraciones contradictorias en reglas
  Escenario: Rechazo de enlaces rotos en skills o numeraciones contradictorias en reglas
    Dado un archivo .agent/skills/*/SKILL.md con enlace ../agent-*/SKILL.md o reglas con numeración duplicada o conteo erróneo
    Cuando se ejecuta la verificación de consistencia de reglas y skills
    Entonces la verificación detecta la desviación y falla reportando el enlace roto o la discrepancia de numeración
