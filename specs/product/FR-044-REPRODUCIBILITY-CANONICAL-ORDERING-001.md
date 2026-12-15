---
id: FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001
type: functional-requirement
title: "reproducibility-canonical-ordering"
status: active
derived-from:
  - UC-083-PDAC-V03-CORE
verification:
  - scenario-ref: SB-044-NOMINAL-REPRODUCIBILITY-CANONICAL-ORDERING
  - scenario-ref: SB-044-FAIL-1-REPRODUCIBILITY-CANONICAL-ORDERING
uses-terms:
  - TERM-083-PDAC-DIGEST
---

## Requisito

Todos los generadores y verificadores de artefactos, grafos, SBOM y reportes de AI-SDLC DEBEN producir salidas deterministas mediante ordenamiento canónico lexicográfico y normalización LF.

## Justificación

Formaliza `FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) derivado de `UC-083-PDAC-V03-CORE`.
