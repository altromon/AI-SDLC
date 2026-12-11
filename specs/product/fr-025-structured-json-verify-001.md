---
id: FR-025-STRUCTURED-JSON-VERIFY-001
type: functional-requirement
title: Emisión de Resultados Estructurados en Formato JSON por CLI
status: active
derived-from:
  - UC-025-STRUCTURED-JSON-VERIFY
verification:
  - scenario-ref: SB-025-NOMINAL-STRUCTURED-JSON-VERIFY
  - scenario-ref: SB-025-FAIL-1-STRUCTURED-JSON-VERIFY
uses-terms:
  - TERM-025-STRUCTURED-JSON-VERIFY
---

## Requisito

La CLI y los módulos verifcadores DEBEN soportar la opción de emitir resultados en formato JSON determinista mediante `--json` o `-o json`, estructurando los campos de veredicto, compuertas evaluadas, conteo de infracciones y detalles sin contaminación de códigos de escape ANSI.

## Justificación

Formaliza `UC-025-STRUCTURED-JSON-VERIFY` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
