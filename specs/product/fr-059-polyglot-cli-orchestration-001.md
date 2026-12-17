---
id: FR-059-POLYGLOT-CLI-ORCHESTRATION-001
type: functional-requirement
title: "polyglot-cli-orchestration"
status: active
derived-from:
  - UC-059-POLYGLOT-CLI-ORCHESTRATION
verification:
  - scenario-ref: SB-059-NOMINAL-POLYGLOT-CLI-ORCHESTRATION
  - scenario-ref: SB-059-FAIL-1-POLYGLOT-CLI-ORCHESTRATION
uses-terms:
  - TERM-059-POLYGLOT-CLI-ORCHESTRATION
---

## Requisito

polyglot-cli-orchestration

## Justificación

Formaliza `UC-059-POLYGLOT-CLI-ORCHESTRATION` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
