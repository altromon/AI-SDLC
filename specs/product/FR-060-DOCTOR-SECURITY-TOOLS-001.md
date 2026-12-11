---
id: FR-060-DOCTOR-SECURITY-TOOLS-001
type: functional-requirement
title: "doctor-security-tools-diagnostics"
status: active
derived-from:
  - UC-060-DOCTOR-SECURITY-TOOLS
verification:
  - scenario-ref: SB-060-NOMINAL-DOCTOR-SECURITY-TOOLS
  - scenario-ref: SB-060-FAIL-1-DOCTOR-SECURITY-TOOLS
uses-terms:
  - TERM-060-DOCTOR-SECURITY-TOOLS
---

## Requisito

doctor-security-tools-diagnostics

## Justificación

Formaliza `UC-060-DOCTOR-SECURITY-TOOLS` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
