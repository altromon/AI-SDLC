---
id: SB-066-FAIL-1-BROKEN-LINKS-OR-NUMBERING
type: structured-behaviour
title: Rechazo de enlaces rotos en skills o numeraciones contradictorias en reglas
status: draft
illustrates:
  - UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-066-CONTEXT-BUDGET-CONSISTENCY-LIFECYCLE
  transition: TR-066-DETECT-DRIFT
given:
  - "un archivo .agent/skills/*/SKILL.md con enlace ../agent-*/SKILL.md o reglas con numeración duplicada o conteo erróneo"
when: se ejecuta la verificación de consistencia de reglas y skills
then:
  - la verificación detecta la desviación y falla reportando el enlace roto o la discrepancia de numeración
uses-terms:
  - TERM-066-CONTEXT-BUDGET-CONSISTENCY
---

## Intención

[COVERS: FAIL-1]
Verifica que la auditoría de consistencia detecta enlaces rotos, secciones `## 4.` duplicadas o discrepancias entre título y número real de mandamientos.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY` y `TR-066-DETECT-DRIFT`.
