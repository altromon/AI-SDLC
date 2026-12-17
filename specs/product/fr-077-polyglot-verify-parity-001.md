---
id: FR-077-POLYGLOT-VERIFY-PARITY-001
type: functional-requirement
title: "polyglot-verify-parity"
status: active
derived-from:
  - UC-077-POLYGLOT-VERIFY-PARITY
verification:
  - scenario-ref: SB-077-NOMINAL-POLYGLOT-VERIFY-PARITY
  - scenario-ref: SB-077-FAIL-1-POLYGLOT-VERIFY-PARITY
uses-terms:
  - TERM-077-POLYGLOT-VERIFY-PARITY
---

## Requisito

polyglot-verify-parity

## Justificación

Formaliza `UC-077-POLYGLOT-VERIFY-PARITY` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
