# language: es
# Source: specs/product/sb-071-fail-1-invalid-feature-input.md
@SB-071-FAIL-1-INVALID-FEATURE-INPUT @automated @regression @UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Rechazo explícito ante archivo .feature inexistente o malformado
  Escenario: Rechazo explícito ante archivo .feature inexistente o malformado
    Dado un archivo .feature inexistente o sin escenarios válidos
    Cuando se invoca aisdlc gherkin scaffold para cs, go o rs
    Entonces el generador falla o rechaza la entrada sin escribir archivos de pasos corruptos
