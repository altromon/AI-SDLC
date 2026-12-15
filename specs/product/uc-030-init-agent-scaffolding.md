---
id: UC-030-INIT-AGENT-SCAFFOLDING
type: use-case
title: Scaffolding de Reglas de Agente en Inicialización de Proyecto
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
uses-terms:
  - TERM-030-INIT-AGENT-SCAFFOLDING
---

# UC-030-INIT-AGENT-SCAFFOLDING: Scaffolding de Reglas de Agente en Inicialización de Proyecto

## Resumen

As a ACT-HUMAN-ENGINEER
I want Inicializar un nuevo proyecto AI-SDLC mediante `aisdlc init` generando automáticamente el andamiaje completo de directorios, esquemas, políticas de calidad y reglas operativas nativas para IDEs (Cursor `.cursorrules` y Google Antigravity `.gemini/rules`).
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El usuario ejecuta el comando `aisdlc init` en un directorio destino.

## Flujo Principal

1. El usuario ejecuta `aisdlc init`.
2. El comando crea la jerarquía canónica (`product/`, `architecture/`, `specs/`, `schemas/`, `compliance/`).
3. Se generan los archivos de políticas (`quality-policy.yaml`, `license-policy.yaml`) y plantillas de agentes.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-030-EVALUATING -> STATE-030-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-030-INIT-AGENT-SCAFFOLDING-001`.
