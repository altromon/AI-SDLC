# language: es
# Source: specs/product/sb-074-fail-1-polyglot-linter-verify-all.md
@SB-074-FAIL-1-POLYGLOT-LINTER-VERIFY-ALL @automated @regression @UC-074-POLYGLOT-LINTER-VERIFY-ALL
Característica: Rechazo determinista en Polyglot Native Linter and Compiler Execution in aisdlc verify all
  Escenario: Rechazo determinista en Polyglot Native Linter and Compiler Execution in aisdlc verify all
    Dado un entorno con precondición incumplida o entrada inválida para UC-074-POLYGLOT-LINTER-VERIFY-ALL
    Cuando se ejecuta UC-074-POLYGLOT-LINTER-VERIFY-ALL con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
