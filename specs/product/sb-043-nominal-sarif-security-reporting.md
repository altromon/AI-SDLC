---
id: SB-043-NOMINAL-SARIF-SECURITY-REPORTING
type: structured-behaviour
title: Generación exitosa de documento SARIF 2.1.0 con hallazgos mapeados
status: active
illustrates:
  - UC-043-SARIF-SECURITY-REPORTING
covers-transition:
  lifecycle: LC-043-SARIF-SECURITY-REPORTING-LIFECYCLE
  transition: TR-043-PASS
given:
  - "un conjunto de violaciones detectadas por SAST y Secretos"
when: "se genera el reporte de seguridad en formato SARIF"
then:
  - "el documento contiene la versión \"2.1.0\" y el esquema oficial de OASIS"
  - "cada hallazgo contiene ubicación física de archivo y línea"
  - "las reglas incluyen metadatos de severidad y taxonomía CWE o OWASP"
uses-terms:
  - TERM-043-SARIF-SECURITY-REPORTING
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-043-SARIF-SECURITY-REPORTING` y `FR-043-SARIF-SECURITY-REPORTING-001`.

## Límites

Cubre `TR-043-PASS` (`STATE-043-EVALUATING -> STATE-043-COMPLETED`) en `LC-043-SARIF-SECURITY-REPORTING-LIFECYCLE`.
