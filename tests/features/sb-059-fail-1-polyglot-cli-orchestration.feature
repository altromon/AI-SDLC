# language: es
# Source: specs/product/sb-059-fail-1-polyglot-cli-orchestration.md
@SB-059-FAIL-1-POLYGLOT-CLI-ORCHESTRATION @automated @regression @UC-059-POLYGLOT-CLI-ORCHESTRATION
Característica: Rechazo determinista en Orquestación políglota de CLIs SAST nativos vía SARIF v2.1.0 e instalador interactivo de herramientas
  Escenario: Rechazo determinista en Orquestación políglota de CLIs SAST nativos vía SARIF v2.1.0 e instalador interactivo de herramientas
    Dado un entorno con precondición incumplida o entrada inválida para UC-059-POLYGLOT-CLI-ORCHESTRATION
    Cuando se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
