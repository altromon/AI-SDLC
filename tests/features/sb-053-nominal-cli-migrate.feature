# language: es
# Source: specs/product/sb-053-nominal-cli-migrate.md
@SB-053-NOMINAL-CLI-MIGRATE @automated @regression @UC-053-CLI-MIGRATE
Característica: Ejecución nominal conforme de Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)
  Escenario: Ejecución nominal conforme de Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)
    Dado un repositorio y entorno conformes para UC-053-CLI-MIGRATE
    Cuando se ejecuta UC-053-CLI-MIGRATE con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
