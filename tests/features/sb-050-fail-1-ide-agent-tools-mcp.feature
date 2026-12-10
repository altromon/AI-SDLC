# language: es
# Source: specs/product/sb-050-fail-1-ide-agent-tools-mcp.md
@SB-050-FAIL-1-IDE-AGENT-TOOLS-MCP @automated @regression @UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
Característica: Rechazo determinista en ide-agent-tools-mcp
  Escenario: Rechazo determinista en ide-agent-tools-mcp
    Dado un entorno con violación determinista para FR-050-IDE-AGENT-TOOLS-MCP-001
    Cuando se valida FR-050-IDE-AGENT-TOOLS-MCP-001 con entradas inválidas
    Entonces la validación de FR-050-IDE-AGENT-TOOLS-MCP-001 falla de forma determinista
