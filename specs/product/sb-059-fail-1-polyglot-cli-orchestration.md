---
id: SB-059-FAIL-1-POLYGLOT-CLI-ORCHESTRATION
type: structured-behaviour
title: "Rechazo determinista en Orquestación políglota de CLIs SAST nativos vía SARIF v2.1.0 e instalador interactivo de herramientas"
status: active
illustrates:
  - UC-059-POLYGLOT-CLI-ORCHESTRATION
covers-transition:
  lifecycle: LC-059-POLYGLOT-CLI-ORCHESTRATION-LIFECYCLE
  transition: TR-059-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-059-POLYGLOT-CLI-ORCHESTRATION"
when: "se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-059-POLYGLOT-CLI-ORCHESTRATION
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-059-POLYGLOT-CLI-ORCHESTRATION` y `FR-059-POLYGLOT-CLI-ORCHESTRATION-001`.

## Límites

Cubre `TR-059-FAIL` (`STATE-059-EVALUATING -> STATE-059-FAILED`) en `LC-059-POLYGLOT-CLI-ORCHESTRATION-LIFECYCLE`.
