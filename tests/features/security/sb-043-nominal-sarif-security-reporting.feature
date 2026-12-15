# language: es
# Source: specs/product/sb-043-nominal-sarif-security-reporting.md
@SB-043-NOMINAL-SARIF-SECURITY-REPORTING @automated @regression @UC-043-SARIF-SECURITY-REPORTING
Característica: Generación exitosa de documento SARIF 2.1.0 con hallazgos mapeados
  Escenario: Generación exitosa de documento SARIF 2.1.0 con hallazgos mapeados
    Dado un conjunto de violaciones detectadas por SAST y Secretos
    Cuando se genera el reporte de seguridad en formato SARIF
    Entonces el documento contiene la versión "2.1.0" y el esquema oficial de OASIS
    Y cada hallazgo contiene ubicación física de archivo y línea
    Y las reglas incluyen metadatos de severidad y taxonomía CWE o OWASP
