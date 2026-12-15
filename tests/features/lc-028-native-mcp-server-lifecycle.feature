# language: es
# Source: specs/product/lc-028-native-mcp-server-lifecycle.md
@LC-028-NATIVE-MCP-SERVER-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Servidor Nativo Model Context Protocol (MCP)
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-028-EVALUATING | El actor invoca UC-028-NATIVE-MCP-SERVER |
      | STATE-028-PENDING | el cliente MCP invoca una herramienta del servidor |
      | STATE-028-PENDING | el cliente solicita "tools/list" e invoca una herramienta de verificación |
