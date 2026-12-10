# language: es
# Source: specs/product/sb-076-fail-1-gherkin-resolver-mcp-parity.md
@SB-076-FAIL-1-GHERKIN-RESOLVER-MCP-PARITY @automated @regression @UC-076-GHERKIN-RESOLVER-MCP-PARITY
Característica: Rechazo determinista en Gherkin Resolver Hardening and MCP Tool Parity for BDD Sync Verification
  Escenario: Rechazo determinista en Gherkin Resolver Hardening and MCP Tool Parity for BDD Sync Verification
    Dado un entorno con precondición incumplida o entrada inválida para UC-076-GHERKIN-RESOLVER-MCP-PARITY
    Cuando se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
