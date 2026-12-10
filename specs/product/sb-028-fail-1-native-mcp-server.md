---
id: SB-028-FAIL-1-NATIVE-MCP-SERVER
type: structured-behaviour
title: Rechazo de parámetros inválidos o rutas fuera del workspace por esquema Zod
status: active
illustrates:
  - UC-028-NATIVE-MCP-SERVER
covers-transition:
  lifecycle: LC-028-NATIVE-MCP-SERVER-LIFECYCLE
  transition: TR-028-FAIL
given:
  - "parámetros con tipos inválidos o una ruta con traversal fuera del root"
when: "el cliente MCP invoca una herramienta del servidor"
then:
  - "la solicitud es rechazada con error estructurado de validación o confinamiento"
uses-terms:
  - TERM-028-NATIVE-MCP-SERVER
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-028-NATIVE-MCP-SERVER` y `FR-028-NATIVE-MCP-SERVER-001`.

## Límites

Cubre `TR-028-FAIL` (`STATE-028-EVALUATING -> STATE-028-FAILED`) en `LC-028-NATIVE-MCP-SERVER-LIFECYCLE`.
