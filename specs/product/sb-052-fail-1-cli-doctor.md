---
id: SB-052-FAIL-1-CLI-DOCTOR
type: structured-behaviour
title: "Rechazo determinista en Diagnóstico determinista de entorno, herramientas y estado del repositorio (aisdlc doctor)"
status: active
illustrates:
  - UC-052-CLI-DOCTOR
covers-transition:
  lifecycle: LC-052-CLI-DOCTOR-LIFECYCLE
  transition: TR-052-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-052-CLI-DOCTOR"
when: "se ejecuta UC-052-CLI-DOCTOR con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-052-CLI-DOCTOR
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-052-CLI-DOCTOR` y `FR-052-CLI-DOCTOR-001`.

## Límites

Cubre `TR-052-FAIL` (`STATE-052-EVALUATING -> STATE-052-FAILED`) en `LC-052-CLI-DOCTOR-LIFECYCLE`.
