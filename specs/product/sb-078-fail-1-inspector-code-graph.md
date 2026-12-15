---
id: SB-078-FAIL-1-INSPECTOR-CODE-GRAPH
type: structured-behaviour
title: "Rechazo determinista en Element Inspector Integration with CodeGraphService for Code-Level Traceability"
status: active
illustrates:
  - UC-078-INSPECTOR-CODE-GRAPH
covers-transition:
  lifecycle: LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE
  transition: TR-078-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-078-INSPECTOR-CODE-GRAPH"
when: "se ejecuta UC-078-INSPECTOR-CODE-GRAPH con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-078-INSPECTOR-CODE-GRAPH
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-078-INSPECTOR-CODE-GRAPH` y `FR-078-INSPECTOR-CODE-GRAPH-001`.

## Límites

Cubre `TR-078-FAIL` (`STATE-078-EVALUATING -> STATE-078-FAILED`) en `LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE`.
