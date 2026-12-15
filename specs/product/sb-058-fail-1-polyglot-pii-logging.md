---
id: SB-058-FAIL-1-POLYGLOT-PII-LOGGING
type: structured-behaviour
title: "Rechazo determinista en Inspección políglota de PII-SAST en logs cruzada con DATA-ASSET-* y privacy-policy.yaml"
status: active
illustrates:
  - UC-058-POLYGLOT-PII-LOGGING
covers-transition:
  lifecycle: LC-058-POLYGLOT-PII-LOGGING-LIFECYCLE
  transition: TR-058-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-058-POLYGLOT-PII-LOGGING"
when: "se ejecuta UC-058-POLYGLOT-PII-LOGGING con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-058-POLYGLOT-PII-LOGGING
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-058-POLYGLOT-PII-LOGGING` y `FR-058-POLYGLOT-PII-LOGGING-001`.

## Límites

Cubre `TR-058-FAIL` (`STATE-058-EVALUATING -> STATE-058-FAILED`) en `LC-058-POLYGLOT-PII-LOGGING-LIFECYCLE`.
