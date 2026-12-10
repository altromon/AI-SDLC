---
id: SB-053-FAIL-1-CLI-MIGRATE
type: structured-behaviour
title: "Rechazo determinista en Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)"
status: active
illustrates:
  - UC-053-CLI-MIGRATE
covers-transition:
  lifecycle: LC-053-CLI-MIGRATE-LIFECYCLE
  transition: TR-053-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-053-CLI-MIGRATE"
when: "se ejecuta UC-053-CLI-MIGRATE con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-053-CLI-MIGRATE
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-053-CLI-MIGRATE` y `FR-053-CLI-MIGRATE-001`.

## Límites

Cubre `TR-053-FAIL` (`STATE-053-EVALUATING -> STATE-053-FAILED`) en `LC-053-CLI-MIGRATE-LIFECYCLE`.
