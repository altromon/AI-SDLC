# language: es
# Source: specs/product/lc-047-mcp-server-hardening-dlp-lifecycle.md
@LC-047-MCP-SERVER-HARDENING-DLP-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Hardening de seguridad del servidor MCP y DLP universal
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-047-EVALUATING | El actor invoca UC-047-MCP-SERVER-HARDENING-DLP |
      | STATE-047-PENDING | se ejecuta UC-047-MCP-SERVER-HARDENING-DLP con entradas y artefactos conformes |
      | STATE-047-PENDING | se ejecuta UC-047-MCP-SERVER-HARDENING-DLP con una precondición incumplida o violación determinista |
