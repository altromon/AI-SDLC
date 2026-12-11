---
id: FR-027-ENV-OUTPUT-JSON-001
type: functional-requirement
title: Configuración Global de Formato JSON por AISDLC_OUTPUT o AISDLC_FORMAT
status: active
derived-from:
  - UC-027-ENV-OUTPUT-JSON
verification:
  - scenario-ref: SB-027-NOMINAL-ENV-OUTPUT-JSON
  - scenario-ref: SB-027-FAIL-1-ENV-OUTPUT-JSON
uses-terms:
  - TERM-027-ENV-OUTPUT-JSON
---

## Requisito

La CLI DEBE inspeccionar las variables de entorno `AISDLC_OUTPUT` y `AISDLC_FORMAT`. Si alguna de ellas está establecida en `json` (insensible a mayúsculas), el comportamiento por defecto de salida de todos los comandos de verificación y reporte DEBE ser JSON estructurado, salvo que se especifique explícitamente un formato alternativo mediante línea de comandos.

## Justificación

Formaliza `UC-027-ENV-OUTPUT-JSON` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
