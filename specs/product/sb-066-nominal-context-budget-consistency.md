---
id: SB-066-NOMINAL-CONTEXT-BUDGET-CONSISTENCY
type: structured-behaviour
title: Regla de presupuesto de contexto y consistencia en reglas, skills y plantillas
status: draft
illustrates:
  - UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-066-CONTEXT-BUDGET-CONSISTENCY-LIFECYCLE
  transition: TR-066-VERIFY-CONSISTENCY
given:
  - "las reglas canónicas en AGENTS.md, .agent/rules/ y agent-templates.ts"
  - "los archivos .agent/skills/*/SKILL.md"
when: se inspeccionan las reglas, plantillas sincronizadas y enlaces de skills
then:
  - "todas las plantillas exigen get_task_context, query_code_graph y search_specs antes de leer process/*.md"
  - "todos los enlaces de agentes resuelven en .agent/agents/agent-*.md y las numeraciones de mandamientos y pasos coinciden"
uses-terms:
  - TERM-066-CONTEXT-BUDGET-CONSISTENCY
---

## Intención

[COVERS: NOMINAL]
Verifica la presencia cross-IDE de la regla de presupuesto de contexto y la consistencia de enlaces y numeraciones tras `aisdlc sync`.

## Límites

Cubre `TR-066-VERIFY-CONSISTENCY` (`CONTEXT-HYDRATING -> RULES-CONSISTENT`) y `FR-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY-001`.
