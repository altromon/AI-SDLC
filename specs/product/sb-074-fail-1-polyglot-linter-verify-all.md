---
id: SB-074-FAIL-1-POLYGLOT-LINTER-VERIFY-ALL
type: structured-behaviour
title: "Rechazo determinista en Polyglot Native Linter and Compiler Execution in aisdlc verify all"
status: active
illustrates:
  - UC-074-POLYGLOT-LINTER-VERIFY-ALL
covers-transition:
  lifecycle: LC-074-POLYGLOT-LINTER-VERIFY-ALL-LIFECYCLE
  transition: TR-074-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-074-POLYGLOT-LINTER-VERIFY-ALL"
when: "se ejecuta UC-074-POLYGLOT-LINTER-VERIFY-ALL con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-074-POLYGLOT-LINTER-VERIFY-ALL
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-074-POLYGLOT-LINTER-VERIFY-ALL` y `FR-074-POLYGLOT-LINTER-VERIFY-ALL-001`.

## Límites

Cubre `TR-074-FAIL` (`STATE-074-EVALUATING -> STATE-074-FAILED`) en `LC-074-POLYGLOT-LINTER-VERIFY-ALL-LIFECYCLE`.
