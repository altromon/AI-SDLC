# language: es
# Source: specs/product/sb-069-fail-1-missing-coding-rules.md
@SB-069-FAIL-1-MISSING-CODING-RULES @automated @regression @UC-069-LANGUAGE-AGNOSTIC-CODING-RULES @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Bloqueo con [CODING-RULES-MISSING] cuando faltan reglas estrictas de un stack
  Escenario: Bloqueo con [CODING-RULES-MISSING] cuando faltan reglas estrictas de un stack
    Dado un repositorio con un stack soportado detectado en subdirectorios pero sin sus archivos de STACK_FILE_MAP en rootDir
    Cuando se ejecuta collectCodingRulesBypassViolations o aisdlc verify friction
    Entonces se emite una violación [CODING-RULES-MISSING] por cada archivo estricto faltante y la verificación falla
