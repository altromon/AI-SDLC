# language: es
# Source: specs/product/sb-053-fail-1-cli-migrate.md
@SB-053-FAIL-1-CLI-MIGRATE @automated @regression @UC-053-CLI-MIGRATE
Característica: Rechazo determinista en Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)
  Escenario: Rechazo determinista en Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)
    Dado un entorno con precondición incumplida o entrada inválida para UC-053-CLI-MIGRATE
    Cuando se ejecuta UC-053-CLI-MIGRATE con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
