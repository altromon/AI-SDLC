---
id: SB-060-FAIL-1-DOCTOR-SECURITY-TOOLS
type: structured-behaviour
title: "Rechazo determinista en Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor"
status: active
illustrates:
  - UC-060-DOCTOR-SECURITY-TOOLS
covers-transition:
  lifecycle: LC-060-DOCTOR-SECURITY-TOOLS-LIFECYCLE
  transition: TR-060-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-060-DOCTOR-SECURITY-TOOLS"
when: "se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-060-DOCTOR-SECURITY-TOOLS
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-060-DOCTOR-SECURITY-TOOLS` y `FR-060-DOCTOR-SECURITY-TOOLS-001`.

## Límites

Cubre `TR-060-FAIL` (`STATE-060-EVALUATING -> STATE-060-FAILED`) en `LC-060-DOCTOR-SECURITY-TOOLS-LIFECYCLE`.
