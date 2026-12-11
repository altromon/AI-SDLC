---
id: SB-057-FAIL-1-SARIF-SAST-INGESTION
type: structured-behaviour
title: "Rechazo determinista en Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista"
status: active
illustrates:
  - UC-057-SARIF-SAST-INGESTION
covers-transition:
  lifecycle: LC-057-SARIF-SAST-INGESTION-LIFECYCLE
  transition: TR-057-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-057-SARIF-SAST-INGESTION"
when: "se ejecuta UC-057-SARIF-SAST-INGESTION con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-057-SARIF-SAST-INGESTION
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-057-SARIF-SAST-INGESTION` y `FR-057-SARIF-SAST-INGESTION-001`.

## Límites

Cubre `TR-057-FAIL` (`STATE-057-EVALUATING -> STATE-057-FAILED`) en `LC-057-SARIF-SAST-INGESTION-LIFECYCLE`.
