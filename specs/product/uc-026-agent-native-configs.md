---
id: UC-026-AGENT-NATIVE-CONFIGS
type: use-case
title: Configuración Nativa y Prevención de Deriva para Agentes
status: active
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
uses-terms:
  - TERM-026-AGENT-NATIVE-CONFIGS
---

# UC-026-AGENT-NATIVE-CONFIGS: Configuración Nativa y Prevención de Deriva para Agentes

## Resumen

As a ACT-AI-AGENT
I want Sincronizar de forma bidireccional y continua las reglas operativas y guardrails del framework con los archivos de configuración nativos de los IDEs de IA (Cursor `.cursorrules`, Google Antigravity/Gemini `.gemini/rules`), detectando cualquier deriva no autorizada mediante hashes deterministas.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El repositorio cuenta con directivas canónicas definidas en `process/09_agent_protocols.md` y políticas asociadas.

## Flujo Principal

1. El usuario o agente ejecuta el comando de sincronización de reglas de agentes.
2. El framework compila las directivas canónicas en los formatos nativos correspondientes.
3. Se verifica la integridad y se previene la manipulación o desactivación no autorizada de guardrails.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-026-EVALUATING -> STATE-026-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-026-AGENT-NATIVE-CONFIGS-001`.
