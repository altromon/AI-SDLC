# language: es
# Source: specs/product/sb-028-nominal-native-mcp-server.md
@SB-028-NOMINAL-NATIVE-MCP-SERVER @automated @regression @UC-028-NATIVE-MCP-SERVER
Característica: Descubrimiento e invocación de herramientas mediante protocolo MCP
  Escenario: Descubrimiento e invocación de herramientas mediante protocolo MCP
    Dado un cliente MCP conectado por transporte stdio al servidor nativo
    Cuando el cliente solicita "tools/list" e invoca una herramienta de verificación
    Entonces el servidor devuelve el catálogo completo y el resultado estructurado de la herramienta
