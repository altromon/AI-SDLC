---
id: JRN-AI-ASSISTED-SDLC
type: journey
title: Flujo Autónomo de Especificación, Verificación y Entrega Determinista
status: active
primary-actor: ACT-HUMAN-ENGINEER
steps:
  - use-case: UC-030-INIT-AGENT-SCAFFOLDING
  - use-case: UC-028-NATIVE-MCP-SERVER
  - use-case: UC-025-STRUCTURED-JSON-VERIFY
---

# JRN-AI-ASSISTED-SDLC: Flujo Autónomo de Desarrollo Asistido por IA

## Objetivo

Representar la experiencia de ciclo de vida completo de un `ACT-AI-AGENT` colaborando con el `ACT-HUMAN-ENGINEER` a través de las herramientas nativas de AI-SDLC desde el scaffolding inicial hasta la verificación determinista antes del release.

## Pasos

1. **Spec Scaffolding & Design**: El agente inicializa la plantilla o especificación SDD utilizando `aisdlc init` / `aisdlc new` (`UC-030-INIT-AGENT-SCAFFOLDING`, `UC-026-AGENT-NATIVE-CONFIGS`).
2. **Implementation & Autonomous Handoff**: El agente implementa código bajo guardrails deterministas, conectándose a herramientas vía `@ai-sdlc/mcp` (`UC-028-NATIVE-MCP-SERVER`) y solicitando aprobación humana mediante handoffs (`UC-031-WORKFLOW-AGENT-HANDOFF`).
3. **Deterministic Verification & Quality Gate**: Verificación formal con salida estructurada JSON y comprobación estricta de trazabilidad antes del release (`UC-025-STRUCTURED-JSON-VERIFY`).
