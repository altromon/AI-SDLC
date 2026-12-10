---
id: FR-078-INSPECTOR-CODE-GRAPH-001
type: functional-requirement
title: "inspector-code-graph"
status: active
derived-from:
  - UC-078-INSPECTOR-CODE-GRAPH
verification:
  - scenario-ref: SB-078-NOMINAL-INSPECTOR-CODE-GRAPH
  - scenario-ref: SB-078-FAIL-1-INSPECTOR-CODE-GRAPH
uses-terms:
  - TERM-078-INSPECTOR-CODE-GRAPH
---

## Requisito

inspector-code-graph

## Justificación

Formaliza `UC-078-INSPECTOR-CODE-GRAPH` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
