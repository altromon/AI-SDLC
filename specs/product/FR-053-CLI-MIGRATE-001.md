---
id: FR-053-CLI-MIGRATE-001
type: functional-requirement
title: "cli-migrate-lifecycle-sync"
status: active
derived-from:
  - UC-053-CLI-MIGRATE
verification:
  - scenario-ref: SB-053-NOMINAL-CLI-MIGRATE
  - scenario-ref: SB-053-FAIL-1-CLI-MIGRATE
uses-terms:
  - TERM-053-CLI-MIGRATE
---

## Requisito

cli-migrate-lifecycle-sync

## Justificación

Formaliza `UC-053-CLI-MIGRATE` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
