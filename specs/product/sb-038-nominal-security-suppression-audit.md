---
id: SB-038-NOMINAL-SECURITY-SUPPRESSION-AUDIT
type: structured-behaviour
title: Supresión válida con fecha futura es aceptada y silencia el hallazgo
status: active
illustrates:
  - UC-038-SECURITY-SUPPRESSION-AUDIT
covers-transition:
  lifecycle: LC-038-SECURITY-SUPPRESSION-AUDIT-LIFECYCLE
  transition: TR-038-PASS
given:
  - "una línea de código con un hallazgo de seguridad y una supresión válida con fecha futura"
when: "se ejecuta la verificación de seguridad"
then:
  - "el hallazgo es tolerado como supresión activa"
  - "la supresión queda registrada en \"reports/SUPPRESSIONS_AUDIT.md\""
uses-terms:
  - TERM-038-SECURITY-SUPPRESSION-AUDIT
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-038-SECURITY-SUPPRESSION-AUDIT` y `FR-038-SECURITY-SUPPRESSION-AUDIT-001`.

## Límites

Cubre `TR-038-PASS` (`STATE-038-EVALUATING -> STATE-038-COMPLETED`) en `LC-038-SECURITY-SUPPRESSION-AUDIT-LIFECYCLE`.
