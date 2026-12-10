---
id: SB-070-FAIL-1-BDD-STEP-LANGUAGE-SYNC
type: structured-behaviour
title: "Rechazo determinista en Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature"
status: active
illustrates:
  - UC-070-BDD-STEP-LANGUAGE-SYNC
covers-transition:
  lifecycle: LC-070-BDD-STEP-LANGUAGE-SYNC-LIFECYCLE
  transition: TR-070-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-070-BDD-STEP-LANGUAGE-SYNC"
when: "se ejecuta UC-070-BDD-STEP-LANGUAGE-SYNC con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-070-BDD-STEP-LANGUAGE-SYNC
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-070-BDD-STEP-LANGUAGE-SYNC` y `FR-070-BDD-STEP-LANGUAGE-SYNC-001`.

## Límites

Cubre `TR-070-FAIL` (`STATE-070-EVALUATING -> STATE-070-FAILED`) en `LC-070-BDD-STEP-LANGUAGE-SYNC-LIFECYCLE`.
