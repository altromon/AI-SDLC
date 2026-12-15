---
id: FR-046-NATIVE-SDK-CLI-AST-001
type: functional-requirement
title: "native-sdk-cli-ast"
status: active
derived-from:
  - UC-078-INSPECTOR-CODE-GRAPH
verification:
  - scenario-ref: SB-046-NOMINAL-NATIVE-SDK-CLI-AST
  - scenario-ref: SB-046-FAIL-1-NATIVE-SDK-CLI-AST
uses-terms:
  - TERM-078-INSPECTOR-CODE-GRAPH
---

## Requisito

El análisis AST de calidad y grafo de código DEBE ejecutarse de forma nativa en TypeScript sin depender de invocaciones frágiles por shell, preservando paridad entre CLI, Core y MCP.

## Justificación

Formaliza `FR-046-NATIVE-SDK-CLI-AST-001` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) derivado de `UC-078-INSPECTOR-CODE-GRAPH`.
