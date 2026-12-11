---
id: FR-073-EXECUTABLE-STRICT-CODING-RULES-001
type: functional-requirement
title: "executable-and-stack-decoupled-strict-coding-rules"
status: active
derived-from:
  - UC-073-EXECUTABLE-STRICT-CODING-RULES
verification:
  - scenario-ref: SB-073-NOMINAL-EXECUTABLE-STRICT-CODING-RULES
  - scenario-ref: SB-073-FAIL-1-EXECUTABLE-STRICT-CODING-RULES
uses-terms:
  - TERM-073-EXECUTABLE-STRICT-CODING-RULES
---

## Requisito

Las reglas estrictas de codificación por stack (TypeScript, Python, Go, Rust, C#, Java) DEBEN ejecutarse de forma determinista y desacoplada mediante configuraciones nativas verificables en CI.

## Justificación

Formaliza `UC-073-EXECUTABLE-STRICT-CODING-RULES` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
