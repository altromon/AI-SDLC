---
id: FR-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY-001
type: functional-requirement
title: context-budget-rule-and-rules-skills-consistency
status: draft
derived-from:
  - UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-066-NOMINAL-CONTEXT-BUDGET-CONSISTENCY
  - scenario-ref: SB-066-FAIL-1-BROKEN-LINKS-OR-NUMBERING
uses-terms:
  - TERM-066-CONTEXT-BUDGET-CONSISTENCY
---

## Requisito
1. `AGENTS.md`, `.agent/rules/ai-sdlc.md` y las plantillas IDE en `packages/core/src/init/agent-templates.ts` DEBEN exigir hidratar el contexto mediante `get_task_context`, `query_code_graph` y `search_specs` antes de leer `process/*.md` (solo bajo demanda).
2. Todas las referencias relativas en `.agent/skills/*/SKILL.md` DEBEN resolver a archivos existentes en `.agent/agents/agent-*.md` (`../../agents/agent-*.md`).
3. El encabezado de mandamientos DEBE coincidir con los 6 mandamientos listados, `.agent/rules/ai-sdlc.md` NO DEBE tener secciones `## 4.` duplicadas, y `.agent/rules/ai-sdlc-code.md` y `.agent/skills/aisdlc-increment/SKILL.md` DEBEN declarar el mismo orden de implementación.

## Justificación
Preserva la ventana de contexto de los agentes y elimina contradicciones y enlaces rotos en las directivas cross-IDE.
