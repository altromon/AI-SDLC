---
id: SB-050-FAIL-1-IDE-AGENT-TOOLS-MCP
type: structured-behaviour
title: "Rechazo determinista en ide-agent-tools-mcp"
status: active
illustrates:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
covers-transition:
  lifecycle: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
  transition: TR-ABORT-MIGRATION
given:
  - "un entorno con violación determinista para FR-050-IDE-AGENT-TOOLS-MCP-001"
when: "se valida FR-050-IDE-AGENT-TOOLS-MCP-001 con entradas inválidas"
then:
  - "la validación de FR-050-IDE-AGENT-TOOLS-MCP-001 falla de forma determinista"
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `FR-050-IDE-AGENT-TOOLS-MCP-001` bajo `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`.

## Límites

Cubre `TR-ABORT-MIGRATION` en `LC-085-PDAC-V5-MIGRATION-LIFECYCLE`.
