---
id: FR-028-NATIVE-MCP-SERVER-001
type: functional-requirement
title: Exposición de Herramientas y Recursos de AI-SDLC mediante Protocolo MCP
status: active
derived-from:
  - UC-028-NATIVE-MCP-SERVER
verification:
  - scenario-ref: SB-028-NOMINAL-NATIVE-MCP-SERVER
  - scenario-ref: SB-028-FAIL-1-NATIVE-MCP-SERVER
uses-terms:
  - TERM-028-NATIVE-MCP-SERVER
---

## Requisito

El sistema DEBE proveer un paquete `@ai-sdlc/mcp` ejecutable que implemente la especificación Model Context Protocol (MCP) a través de transporte stdio, exponiendo las herramientas operativas (`new`, `verify`, `report`, `sdd_*`) y recursos del framework con validación de parámetros mediante esquemas Zod.

## Justificación

Formaliza `UC-028-NATIVE-MCP-SERVER` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
