# language: es
# Source: specs/product/lc-043-sarif-security-reporting-lifecycle.md
@LC-043-SARIF-SECURITY-REPORTING-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Generación de Reportes de Seguridad SAST y Secretos en Estándar OASIS SARIF 2.1.0
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-043-EVALUATING | El actor invoca UC-043-SARIF-SECURITY-REPORTING |
      | STATE-043-PENDING | se genera el reporte de seguridad en formato SARIF |
      | STATE-043-PENDING | se serializa el hallazgo a formato SARIF |
