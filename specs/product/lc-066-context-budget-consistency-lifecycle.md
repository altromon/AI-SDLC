---
id: LC-066-CONTEXT-BUDGET-CONSISTENCY-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Presupuesto de Contexto y Consistencia de Reglas
status: draft
subject: TERM-066-CONTEXT-BUDGET-CONSISTENCY
states:
  - id: RULES-INSPECTION
    title: Inspeccionando Reglas, Skills y Plantillas IDE
    initial: true
  - id: CONTEXT-HYDRATING
    title: Hidratando Contexto Indexado Cross-IDE
  - id: RULES-CONSISTENT
    title: Reglas y Skills Consistentes Sin Deriva
    terminal: true
  - id: CONSISTENCY-DRIFT-DETECTED
    title: Deriva, Enlace Roto o Numeración Contradictoria Detectada
    terminal: true
transitions:
  - id: TR-066-APPLY-CONTEXT-BUDGET
    title: Aplicar Presupuesto de Contexto Indexado
    from:
      - RULES-INSPECTION
    to: CONTEXT-HYDRATING
    trigger: El agente consulta las reglas canónicas y sincronizadas por aisdlc sync
  - id: TR-066-VERIFY-CONSISTENCY
    title: Verificar Enlaces y Numeración Coherente
    from:
      - CONTEXT-HYDRATING
    to: RULES-CONSISTENT
    trigger: Todos los enlaces resuelven en .agent/agents/ y las numeraciones coinciden
  - id: TR-066-DETECT-DRIFT
    title: Rechazar Enlaces Rotos o Numeración Contradictoria
    from:
      - RULES-INSPECTION
    to: CONSISTENCY-DRIFT-DETECTED
    trigger: "Existen enlaces ../agent-*/SKILL.md rotos, secciones ## 4. duplicadas o conteo erróneo"
---

## Propósito

Define la máquina de estados para la regla de presupuesto de contexto cross-IDE y la consistencia entre reglas, skills y plantillas (`UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY`).

## Invariantes

Todos los rulesets sincronizados mantienen la misma directiva de presupuesto de contexto, cero enlaces rotos en skills y numeración única y coherente de mandamientos y pasos.

## Semántica de Estados

- `RULES-INSPECTION`: estado inicial al inspeccionar `AGENTS.md`, `.agent/rules/`, `.agent/skills/` y `agent-templates.ts`.
- `CONTEXT-HYDRATING`: estado intermedio donde se priorizan `get_task_context`, `query_code_graph` y `search_specs`.
- [RULES-CONSISTENT -> NOMINAL]
- [CONSISTENCY-DRIFT-DETECTED -> FAIL]

## Semántica de Transiciones

- `TR-066-APPLY-CONTEXT-BUDGET`: `RULES-INSPECTION -> CONTEXT-HYDRATING` aplicando la regla de presupuesto de contexto.
- `TR-066-VERIFY-CONSISTENCY`: `CONTEXT-HYDRATING -> RULES-CONSISTENT` con cero enlaces rotos y numeración alineada.
- `TR-066-DETECT-DRIFT`: `RULES-INSPECTION -> CONSISTENCY-DRIFT-DETECTED` ante enlaces rotos o discrepancias de conteo.

## Límites

Aplica a `AGENTS.md`, `.agent/rules/*.md`, `.agent/skills/*/SKILL.md` y `packages/core/src/init/agent-templates.ts`.
