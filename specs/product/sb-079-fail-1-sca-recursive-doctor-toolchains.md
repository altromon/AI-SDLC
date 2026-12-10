---
id: SB-079-FAIL-1-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
type: structured-behaviour
title: "Rechazo determinista en Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains"
status: active
illustrates:
  - UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
covers-transition:
  lifecycle: LC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-LIFECYCLE
  transition: TR-079-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS"
when: "se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS` y `FR-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-001`.

## Límites

Cubre `TR-079-FAIL` (`STATE-079-EVALUATING -> STATE-079-FAILED`) en `LC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-LIFECYCLE`.
