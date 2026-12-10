---
id: SB-061-FAIL-1-INCREMENT-PROFILE-AND-SEMVER-GUARD
type: structured-behaviour
title: "Rechazo determinista en Selección interactiva de perfil de fricción, versionado SemVer por precedencia en aisdlc-increment y bloqueo determinista SDD en guard-branch.cjs"
status: active
illustrates:
  - UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
covers-transition:
  lifecycle: LC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-LIFECYCLE
  transition: TR-061-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD"
when: "se ejecuta UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD` y `FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001`.

## Límites

Cubre `TR-061-FAIL` (`STATE-061-EVALUATING -> STATE-061-FAILED`) en `LC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-LIFECYCLE`.
