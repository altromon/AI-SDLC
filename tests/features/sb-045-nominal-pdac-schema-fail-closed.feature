# language: es
# Source: specs/product/sb-045-nominal-pdac-schema-fail-closed.md
@SB-045-NOMINAL-PDAC-SCHEMA-FAIL-CLOSED @automated @regression @UC-083-PDAC-V03-CORE
Característica: Ejecución nominal conforme de pdac-schema-fail-closed
  Escenario: Ejecución nominal conforme de pdac-schema-fail-closed
    Dado un repositorio y entorno conformes para FR-045-PDAC-SCHEMA-FAIL-CLOSED-001
    Cuando se valida FR-045-PDAC-SCHEMA-FAIL-CLOSED-001 con artefactos conformes
    Entonces la validación de FR-045-PDAC-SCHEMA-FAIL-CLOSED-001 finaliza con éxito
