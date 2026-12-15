---
id: FR-047-MCP-SERVER-HARDENING-DLP-001
type: functional-requirement
title: "mcp-server-hardening-dlp"
status: active
derived-from:
  - UC-047-MCP-SERVER-HARDENING-DLP
verification:
  - scenario-ref: SB-047-NOMINAL-MCP-SERVER-HARDENING-DLP
  - scenario-ref: SB-047-FAIL-1-MCP-SERVER-HARDENING-DLP
uses-terms:
  - TERM-047-MCP-SERVER-HARDENING-DLP
---

## Requisito

mcp-server-hardening-dlp

## Justificación

Formaliza `UC-047-MCP-SERVER-HARDENING-DLP` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
