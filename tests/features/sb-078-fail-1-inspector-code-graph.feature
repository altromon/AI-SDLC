# language: es
# Source: specs/product/sb-078-fail-1-inspector-code-graph.md
@SB-078-FAIL-1-INSPECTOR-CODE-GRAPH @automated @regression @UC-078-INSPECTOR-CODE-GRAPH
Característica: Rechazo determinista en Element Inspector Integration with CodeGraphService for Code-Level Traceability
  Escenario: Rechazo determinista en Element Inspector Integration with CodeGraphService for Code-Level Traceability
    Dado un entorno con precondición incumplida o entrada inválida para UC-078-INSPECTOR-CODE-GRAPH
    Cuando se ejecuta UC-078-INSPECTOR-CODE-GRAPH con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
