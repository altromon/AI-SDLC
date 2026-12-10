---
id: FR-074-POLYGLOT-LINTER-VERIFY-ALL-001
type: functional-requirement
title: "polyglot-linter-verify-all"
status: active
derived-from:
  - UC-074-POLYGLOT-LINTER-VERIFY-ALL
verification:
  - scenario-ref: SB-074-NOMINAL-POLYGLOT-LINTER-VERIFY-ALL
  - scenario-ref: SB-074-FAIL-1-POLYGLOT-LINTER-VERIFY-ALL
uses-terms:
  - TERM-074-POLYGLOT-LINTER-VERIFY-ALL
---

## Requisito

polyglot-linter-verify-all

## Justificación

Formaliza `UC-074-POLYGLOT-LINTER-VERIFY-ALL` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
