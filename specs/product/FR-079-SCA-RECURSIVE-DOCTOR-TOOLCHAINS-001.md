---
id: FR-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-001
type: functional-requirement
title: "sca-recursive-doctor-toolchains"
status: active
derived-from:
  - UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
verification:
  - scenario-ref: SB-079-NOMINAL-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
  - scenario-ref: SB-079-FAIL-1-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
uses-terms:
  - TERM-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
---

## Requisito

sca-recursive-doctor-toolchains

## Justificación

Formaliza `UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
