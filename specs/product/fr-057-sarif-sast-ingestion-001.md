---
id: FR-057-SARIF-SAST-INGESTION-001
type: functional-requirement
title: "sarif-sast-ingestion"
status: active
derived-from:
  - UC-057-SARIF-SAST-INGESTION
verification:
  - scenario-ref: SB-057-NOMINAL-SARIF-SAST-INGESTION
  - scenario-ref: SB-057-FAIL-1-SARIF-SAST-INGESTION
uses-terms:
  - TERM-057-SARIF-SAST-INGESTION
---

## Requisito

sarif-sast-ingestion

## Justificación

Formaliza `UC-057-SARIF-SAST-INGESTION` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
