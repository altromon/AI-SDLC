---
id: SB-038-FAIL-1-SECURITY-SUPPRESSION-AUDIT
type: structured-behaviour
title: Supresión con fecha de expiración vencida bloquea el Quality Gate
status: active
illustrates:
  - UC-038-SECURITY-SUPPRESSION-AUDIT
covers-transition:
  lifecycle: LC-038-SECURITY-SUPPRESSION-AUDIT-LIFECYCLE
  transition: TR-038-FAIL
given:
  - "una línea de código con un hallazgo de seguridad y una supresión con fecha de caducidad pasada"
when: "se ejecuta la verificación de seguridad"
then:
  - "la supresión es identificada como expirada"
  - "el Quality Gate de seguridad falla inmediatamente con código de salida 1"
uses-terms:
  - TERM-038-SECURITY-SUPPRESSION-AUDIT
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-038-SECURITY-SUPPRESSION-AUDIT` y `FR-038-SECURITY-SUPPRESSION-AUDIT-001`.

## Límites

Cubre `TR-038-FAIL` (`STATE-038-EVALUATING -> STATE-038-FAILED`) en `LC-038-SECURITY-SUPPRESSION-AUDIT-LIFECYCLE`.
