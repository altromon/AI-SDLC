# language: es
# Source: specs/product/sb-052-fail-1-cli-doctor.md
@SB-052-FAIL-1-CLI-DOCTOR @automated @regression @UC-052-CLI-DOCTOR
Característica: Rechazo determinista en Diagnóstico determinista de entorno, herramientas y estado del repositorio (aisdlc doctor)
  Escenario: Rechazo determinista en Diagnóstico determinista de entorno, herramientas y estado del repositorio (aisdlc doctor)
    Dado un entorno con precondición incumplida o entrada inválida para UC-052-CLI-DOCTOR
    Cuando se ejecuta UC-052-CLI-DOCTOR con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
