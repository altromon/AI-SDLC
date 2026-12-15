# language: es
# Source: specs/product/sb-028-fail-1-native-mcp-server.md
@SB-028-FAIL-1-NATIVE-MCP-SERVER @automated @regression @UC-028-NATIVE-MCP-SERVER
Característica: Rechazo de parámetros inválidos o rutas fuera del workspace por esquema Zod
  Escenario: Rechazo de parámetros inválidos o rutas fuera del workspace por esquema Zod
    Dado parámetros con tipos inválidos o una ruta con traversal fuera del root
    Cuando el cliente MCP invoca una herramienta del servidor
    Entonces la solicitud es rechazada con error estructurado de validación o confinamiento
