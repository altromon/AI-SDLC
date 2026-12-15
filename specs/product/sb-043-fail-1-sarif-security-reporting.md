---
id: SB-043-FAIL-1-SARIF-SECURITY-REPORTING
type: structured-behaviour
title: Detección de vulnerabilidades bloqueantes reflejadas como error en SARIF
status: active
illustrates:
  - UC-043-SARIF-SECURITY-REPORTING
covers-transition:
  lifecycle: LC-043-SARIF-SECURITY-REPORTING-LIFECYCLE
  transition: TR-043-FAIL
given:
  - "una violación crítica de inyección de comandos o credencial expuesta"
when: "se serializa el hallazgo a formato SARIF"
then:
  - "el resultado se categoriza con nivel \"error\""
  - "se incluye la recomendación y mensaje descriptivo de remediación"
uses-terms:
  - TERM-043-SARIF-SECURITY-REPORTING
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-043-SARIF-SECURITY-REPORTING` y `FR-043-SARIF-SECURITY-REPORTING-001`.

## Límites

Cubre `TR-043-FAIL` (`STATE-043-EVALUATING -> STATE-043-FAILED`) en `LC-043-SARIF-SECURITY-REPORTING-LIFECYCLE`.
