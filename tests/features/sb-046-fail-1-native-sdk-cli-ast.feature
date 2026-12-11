# language: es
# Source: specs/product/sb-046-fail-1-native-sdk-cli-ast.md
@SB-046-FAIL-1-NATIVE-SDK-CLI-AST @automated @regression @UC-078-INSPECTOR-CODE-GRAPH
Característica: Rechazo determinista en native-sdk-cli-ast
  Escenario: Rechazo determinista en native-sdk-cli-ast
    Dado un entorno con violación determinista para FR-046-NATIVE-SDK-CLI-AST-001
    Cuando se valida FR-046-NATIVE-SDK-CLI-AST-001 con entradas inválidas
    Entonces la validación de FR-046-NATIVE-SDK-CLI-AST-001 falla de forma determinista
