# language: es
# Source: specs/product/sb-044-nominal-reproducibility-canonical-ordering.md
@SB-044-NOMINAL-REPRODUCIBILITY-CANONICAL-ORDERING @automated @regression @UC-083-PDAC-V03-CORE
Característica: Ejecución nominal conforme de reproducibility-canonical-ordering
  Escenario: Ejecución nominal conforme de reproducibility-canonical-ordering
    Dado un repositorio y entorno conformes para FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001
    Cuando se valida FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001 con artefactos conformes
    Entonces la validación de FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001 finaliza con éxito
