---
id: FR-052-CLI-DOCTOR-001
type: functional-requirement
title: "cli-doctor-health-check"
status: active
derived-from:
  - UC-052-CLI-DOCTOR
verification:
  - scenario-ref: SB-052-NOMINAL-CLI-DOCTOR
  - scenario-ref: SB-052-FAIL-1-CLI-DOCTOR
uses-terms:
  - TERM-052-CLI-DOCTOR
---

## Requisito

cli-doctor-health-check

## Justificación

Formaliza `UC-052-CLI-DOCTOR` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
