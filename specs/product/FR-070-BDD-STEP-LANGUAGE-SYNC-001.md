---
id: FR-070-BDD-STEP-LANGUAGE-SYNC-001
type: functional-requirement
title: "bdd-step-language-sync"
status: active
derived-from:
  - UC-070-BDD-STEP-LANGUAGE-SYNC
verification:
  - scenario-ref: SB-070-NOMINAL-BDD-STEP-LANGUAGE-SYNC
  - scenario-ref: SB-070-FAIL-1-BDD-STEP-LANGUAGE-SYNC
uses-terms:
  - TERM-070-BDD-STEP-LANGUAGE-SYNC
---

## Requisito

bdd-step-language-sync

## Justificación

Formaliza `UC-070-BDD-STEP-LANGUAGE-SYNC` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
