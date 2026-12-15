# language: es
# Source: specs/product/sb-042-nominal-bounded-contexts-and-docs.md
@SB-042-NOMINAL-BOUNDED-CONTEXTS-AND-DOCS @automated @regression @UC-042-BOUNDED-CONTEXTS-AND-DOCS
Característica: Los Bounded Contexts activos existen y validan contra su esquema
  Escenario: Los Bounded Contexts activos existen y validan contra su esquema
    Dado el directorio "product/bounded-contexts" en el repositorio
    Cuando se validan los archivos "BC-AI-SDLC-GOVERNANCE.md", "BC-OPERATOR-INTERFACE.md" y "BC-AGENT-INTERFACE.md"
    Entonces todos los artefactos cumplen con "bounded-context.schema.json"
    Y declaran sus componentes asociados "CMP-CORE", "CMP-CLI" y "CMP-MCP-SERVER"
