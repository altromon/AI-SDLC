# language: es
# Source: specs/product/sb-076-nominal-gherkin-resolver-mcp-parity.md
@SB-076-NOMINAL-GHERKIN-RESOLVER-MCP-PARITY @automated @regression @UC-076-GHERKIN-RESOLVER-MCP-PARITY
Característica: Ejecución nominal conforme de Gherkin Resolver Hardening and MCP Tool Parity for BDD Sync Verification
  Escenario: Ejecución nominal conforme de Gherkin Resolver Hardening and MCP Tool Parity for BDD Sync Verification
    Dado un repositorio y entorno conformes para UC-076-GHERKIN-RESOLVER-MCP-PARITY
    Cuando se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
