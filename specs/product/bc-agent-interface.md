---
id: BC-AGENT-INTERFACE
type: bounded-context
title: AI-SDLC Agent Interface Bounded Context
status: active
---

# BC-AGENT-INTERFACE: AI-SDLC Agent Interface Bounded Context

## Propósito

Subdominio de soporte enfocado en la interoperabilidad nativa con agentes autónomos de inteligencia artificial (Cursor, Claude Code, Antigravity, GitHub Copilot, VS Code), transformando las capacidades de gobernanza del framework en herramientas y recursos ejecutables vía MCP (`CMP-MCP-SERVER`, `@ai-sdlc/mcp`).

## Límites

- **Dentro del límite**: Herramientas MCP (`verify`, `report`, `sdd_deposit`, etc.), recursos de contexto (`prompts/`, `schemas/`), transporte JSON-RPC stdio hermético.
- **Fuera del límite**: Lógica de negocio normativa y motores de verificación de `BC-AI-SDLC-GOVERNANCE`.
