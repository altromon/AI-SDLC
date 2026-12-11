---
id: SB-051-FAIL-1-REGULATORY-COMPLIANCE-BUNDLE
type: structured-behaviour
title: "Rechazo determinista en Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)"
status: active
illustrates:
  - UC-051-REGULATORY-COMPLIANCE-BUNDLE
covers-transition:
  lifecycle: LC-051-REGULATORY-COMPLIANCE-BUNDLE-LIFECYCLE
  transition: TR-051-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-051-REGULATORY-COMPLIANCE-BUNDLE"
when: "se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-051-REGULATORY-COMPLIANCE-BUNDLE
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-051-REGULATORY-COMPLIANCE-BUNDLE` y `FR-051-REGULATORY-COMPLIANCE-BUNDLE-001`.

## Límites

Cubre `TR-051-FAIL` (`STATE-051-EVALUATING -> STATE-051-FAILED`) en `LC-051-REGULATORY-COMPLIANCE-BUNDLE-LIFECYCLE`.
