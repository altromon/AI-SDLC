---
id: UC-028-NATIVE-MCP-SERVER
type: use-case
title: Servidor Nativo Model Context Protocol (MCP)
status: active
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-028-NATIVE-MCP-SERVER
---

# UC-028-NATIVE-MCP-SERVER: Servidor Nativo Model Context Protocol (MCP)

## Resumen

As a ACT-AI-AGENT
I want Proporcionar un servidor Model Context Protocol (MCP) nativo (`@ai-sdlc/mcp`) que exponga herramientas granulares, comandos resumen (`new`, `verify`, `report`) y recursos canónicos del framework a clientes IDE y agentes de IA a través de transporte stdio sin latencia de subprocesos externos.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` Cliente MCP configurado (ej. Claude Desktop, Cursor, Antigravity) para conectarse al binario de AI-SDLC.

## Flujo Principal

1. El cliente MCP inicializa la sesión mediante transporte stdio.
2. El servidor negocia capacidades y expone el catálogo de herramientas y recursos.
3. El agente invoca herramientas deterministas como `verify` o `report` recibiendo respuestas estructuradas en memoria.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-028-EVALUATING -> STATE-028-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-028-NATIVE-MCP-SERVER-001`.
