# language: es
# Source: specs/product/sb-077-fail-1-polyglot-verify-parity.md
@SB-077-FAIL-1-POLYGLOT-VERIFY-PARITY @automated @regression @UC-077-POLYGLOT-VERIFY-PARITY
Característica: Rechazo determinista en Polyglot Parity for Traceability, Quality Gate, and Test Discovery Verifiers
  Escenario: Rechazo determinista en Polyglot Parity for Traceability, Quality Gate, and Test Discovery Verifiers
    Dado un entorno con precondición incumplida o entrada inválida para UC-077-POLYGLOT-VERIFY-PARITY
    Cuando se ejecuta UC-077-POLYGLOT-VERIFY-PARITY con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
