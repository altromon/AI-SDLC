# language: es
# Source: specs/product/sb-027-fail-1-normalize-ide-rulesets.md
@SB-027-FAIL-1-NORMALIZE-IDE-RULESETS @automated @regression @UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
Característica: Rechazo determinista en normalize-ide-rulesets
  Escenario: Rechazo determinista en normalize-ide-rulesets
    Dado un entorno con violación determinista para FR-027-NORMALIZE-IDE-RULESETS-001
    Cuando se valida FR-027-NORMALIZE-IDE-RULESETS-001 con entradas inválidas
    Entonces la validación de FR-027-NORMALIZE-IDE-RULESETS-001 falla de forma determinista
