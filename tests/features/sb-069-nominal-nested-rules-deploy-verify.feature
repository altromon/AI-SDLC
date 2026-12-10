# language: es
# Source: specs/product/sb-069-nominal-nested-rules-deploy-verify.md
@SB-069-NOMINAL-NESTED-RULES-DEPLOY-VERIFY @automated @regression @UC-069-LANGUAGE-AGNOSTIC-CODING-RULES @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Detección recursiva de stacks y despliegue/verificación uniforme de reglas
  Escenario: Detección recursiva de stacks y despliegue/verificación uniforme de reglas
    Dado un repositorio con manifiestos anidados en subdirectorios como src/App/App.csproj y services/api/go.mod
    Cuando se ejecutan detectProjectStacks, aisdlc init o aisdlc migrate y collectCodingRulesBypassViolations
    Entonces todos los stacks anidados son detectados y sus archivos de STACK_FILE_MAP se despliegan en rootDir
    Y collectCodingRulesBypassViolations retorna cero violaciones cuando las reglas están intactas
