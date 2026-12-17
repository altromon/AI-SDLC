---
id: FR-076-GHERKIN-RESOLVER-MCP-PARITY-001
type: functional-requirement
title: "gherkin-resolver-mcp-parity"
status: active
derived-from:
  - UC-076-GHERKIN-RESOLVER-MCP-PARITY
verification:
  - scenario-ref: SB-076-NOMINAL-GHERKIN-RESOLVER-MCP-PARITY
  - scenario-ref: SB-076-FAIL-1-GHERKIN-RESOLVER-MCP-PARITY
uses-terms:
  - TERM-076-GHERKIN-RESOLVER-MCP-PARITY
---

## Requisito

gherkin-resolver-mcp-parity

## Justificación

Formaliza `UC-076-GHERKIN-RESOLVER-MCP-PARITY` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
