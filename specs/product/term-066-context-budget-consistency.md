---
id: TERM-066-CONTEXT-BUDGET-CONSISTENCY
type: domain-term
title: Presupuesto de Contexto Cross-IDE y Consistencia de Reglas
status: draft
defined-in: BC-AGENT-INTERFACE
---

## Definición

Directiva operativa cross-IDE que obliga a hidratar el contexto mediante `get_task_context`, `query_code_graph` y `search_specs` antes de leer `process/*.md` o directorios completos, acompañada de enlaces válidos en `.agent/skills/*/SKILL.md` y numeración coherente en `AGENTS.md`, `.agent/rules/` y `agent-templates.ts`.

## Diferenciar De

Se distingue de la lectura masiva de documentación o código completo y de las reglas específicas de un único IDE.

## Uso

Sincronizado en `AGENTS.md`, `.agent/rules/ai-sdlc.md`, `.agent/rules/ai-sdlc-code.md`, `.agent/skills/*/SKILL.md` y `aisdlc sync`.
