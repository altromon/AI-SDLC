---
id: FR-050-IDE-AGENT-TOOLS-MCP-001
type: functional-requirement
title: "ide-agent-tools-mcp"
status: active
derived-from:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
verification:
  - scenario-ref: SB-050-NOMINAL-IDE-AGENT-TOOLS-MCP
  - scenario-ref: SB-050-FAIL-1-IDE-AGENT-TOOLS-MCP
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---

## Requisito

El servidor MCP de AI-SDLC DEBE exponer herramientas tipadas y confinadas al workspace (`verify`, `inspect_element`, `query_code_graph`, `sdd_*`) consumibles de forma homogénea por todos los IDEs compatibles.

## Justificación

Formaliza `FR-050-IDE-AGENT-TOOLS-MCP-001` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) derivado de `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`.
