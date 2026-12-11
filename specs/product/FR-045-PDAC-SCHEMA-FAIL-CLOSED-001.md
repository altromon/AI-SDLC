---
id: FR-045-PDAC-SCHEMA-FAIL-CLOSED-001
type: functional-requirement
title: "pdac-schema-fail-closed"
status: active
derived-from:
  - UC-083-PDAC-V03-CORE
verification:
  - scenario-ref: SB-045-NOMINAL-PDAC-SCHEMA-FAIL-CLOSED
  - scenario-ref: SB-045-FAIL-1-PDAC-SCHEMA-FAIL-CLOSED
uses-terms:
  - TERM-083-PDAC-DIGEST
---

## Requisito

El motor de validación PDaC DEBE operar en modo fail-closed frente a esquemas JSON Draft 2020-12 (`additionalProperties: false`), rechazando propiedades desconocidas, alias YAML o claves duplicadas.

## Justificación

Formaliza `FR-045-PDAC-SCHEMA-FAIL-CLOSED-001` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) derivado de `UC-083-PDAC-V03-CORE`.
