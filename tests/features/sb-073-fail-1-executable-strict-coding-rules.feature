# language: es
# Source: specs/product/sb-073-fail-1-executable-strict-coding-rules.md
@SB-073-FAIL-1-EXECUTABLE-STRICT-CODING-RULES @automated @regression @UC-073-EXECUTABLE-STRICT-CODING-RULES
Característica: Rechazo determinista en Reglas estrictas de codificación ejecutables y desacopladas por stack
  Escenario: Rechazo determinista en Reglas estrictas de codificación ejecutables y desacopladas por stack
    Dado un entorno con precondición incumplida o entrada inválida para UC-073-EXECUTABLE-STRICT-CODING-RULES
    Cuando se ejecuta UC-073-EXECUTABLE-STRICT-CODING-RULES con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
