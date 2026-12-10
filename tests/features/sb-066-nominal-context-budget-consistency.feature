# language: es
# Source: specs/product/sb-066-nominal-context-budget-consistency.md
@SB-066-NOMINAL-CONTEXT-BUDGET-CONSISTENCY @automated @regression @UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Regla de presupuesto de contexto y consistencia en reglas, skills y plantillas
  Escenario: Regla de presupuesto de contexto y consistencia en reglas, skills y plantillas
    Dado las reglas canónicas en AGENTS.md, .agent/rules/ y agent-templates.ts
    Y los archivos .agent/skills/*/SKILL.md
    Cuando se inspeccionan las reglas, plantillas sincronizadas y enlaces de skills
    Entonces todas las plantillas exigen get_task_context, query_code_graph y search_specs antes de leer process/*.md
    Y todos los enlaces de agentes resuelven en .agent/agents/agent-*.md y las numeraciones de mandamientos y pasos coinciden
