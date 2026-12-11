# language: es
# Source: specs/product/lc-076-gherkin-resolver-mcp-parity-lifecycle.md
@LC-076-GHERKIN-RESOLVER-MCP-PARITY-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Gherkin Resolver Hardening and MCP Tool Parity for BDD Sync Verification
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-076-EVALUATING | El actor invoca UC-076-GHERKIN-RESOLVER-MCP-PARITY |
      | STATE-076-PENDING | se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con entradas y artefactos conformes |
      | STATE-076-PENDING | se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con una precondición incumplida o violación determinista |
