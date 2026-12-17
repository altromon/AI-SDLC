---
id: FR-058-POLYGLOT-PII-LOGGING-001
type: functional-requirement
title: "polyglot-pii-logging"
status: active
derived-from:
  - UC-058-POLYGLOT-PII-LOGGING
verification:
  - scenario-ref: SB-058-NOMINAL-POLYGLOT-PII-LOGGING
  - scenario-ref: SB-058-FAIL-1-POLYGLOT-PII-LOGGING
uses-terms:
  - TERM-058-POLYGLOT-PII-LOGGING
---

## Requisito

polyglot-pii-logging

## Justificación

Formaliza `UC-058-POLYGLOT-PII-LOGGING` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
