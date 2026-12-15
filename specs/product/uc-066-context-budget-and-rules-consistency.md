---
id: UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY
type: use-case
title: Regla de presupuesto de contexto cross-IDE y consistencia de reglas y skills
status: draft
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-066-CONTEXT-BUDGET-CONSISTENCY
---

# UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY: Regla de presupuesto de contexto cross-IDE y consistencia de reglas y skills

## Resumen
As a ACT-AI-AGENT
I want hidratar el contexto de cada tarea usando primero las herramientas indexadas (`get_task_context`, `query_code_graph` y `search_specs`) en lugar de leer en bloque `process/*.md`, y operar sobre reglas y skills sin enlaces rotos ni numeraciones contradictorias
To minimizar el consumo de ventana de contexto y evitar deriva operativa entre `AGENTS.md`, `.agent/rules/`, `.agent/skills/` y `aisdlc sync`.

## Precondiciones
- `[PRE-1]` El repositorio mantiene sus reglas y skills canónicas en `AGENTS.md`, `.agent/rules/*.md`, `.agent/skills/*/SKILL.md` y `packages/core/src/init/agent-templates.ts`.

## Flujo Principal
1. El agente inicia una tarea y consulta la regla de presupuesto de contexto en `AGENTS.md`, `.agent/rules/ai-sdlc.md` y los rulesets generados por `aisdlc sync` (`RULES-INSPECTION -> CONTEXT-HYDRATING`).
2. El agente hidrata el contexto mediante `get_task_context`, `query_code_graph` y `search_specs`, tratando `process/*.md` solo bajo demanda.
3. Todos los enlaces en `.agent/skills/*/SKILL.md` apuntan a `.agent/agents/agent-*.md`, el conteo de mandamientos coincide con los 6 ítems, no hay `## 4.` duplicado y el orden de implementación coincide entre `ai-sdlc-code.md` y `aisdlc-increment/SKILL.md` (`CONTEXT-HYDRATING -> RULES-CONSISTENT`).

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si algún skill conserva un enlace roto `../agent-*/SKILL.md`, existe numeración `## 4.` duplicada o el conteo de mandamientos o pasos difiere, la verificación de consistencia detecta la deriva y falla (`CONSISTENCY-DRIFT-DETECTED`).

## Restricciones No Funcionales
- **Agnóstico al IDE**: La regla y consistencia aplican por igual en todos los rulesets generados por `aisdlc sync` con cero enlaces rotos.
