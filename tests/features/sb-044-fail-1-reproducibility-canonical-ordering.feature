# language: es
# Source: specs/product/sb-044-fail-1-reproducibility-canonical-ordering.md
@SB-044-FAIL-1-REPRODUCIBILITY-CANONICAL-ORDERING @automated @regression @UC-083-PDAC-V03-CORE
Característica: Rechazo determinista en reproducibility-canonical-ordering
  Escenario: Rechazo determinista en reproducibility-canonical-ordering
    Dado un entorno con violación determinista para FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001
    Cuando se valida FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001 con entradas inválidas
    Entonces la validación de FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001 falla de forma determinista
