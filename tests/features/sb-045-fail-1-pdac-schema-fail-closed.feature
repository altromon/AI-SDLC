# language: es
# Source: specs/product/sb-045-fail-1-pdac-schema-fail-closed.md
@SB-045-FAIL-1-PDAC-SCHEMA-FAIL-CLOSED @automated @regression @UC-083-PDAC-V03-CORE
Característica: Rechazo determinista en pdac-schema-fail-closed
  Escenario: Rechazo determinista en pdac-schema-fail-closed
    Dado un entorno con violación determinista para FR-045-PDAC-SCHEMA-FAIL-CLOSED-001
    Cuando se valida FR-045-PDAC-SCHEMA-FAIL-CLOSED-001 con entradas inválidas
    Entonces la validación de FR-045-PDAC-SCHEMA-FAIL-CLOSED-001 falla de forma determinista
