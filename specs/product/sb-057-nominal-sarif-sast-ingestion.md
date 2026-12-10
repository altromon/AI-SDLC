---
id: SB-057-NOMINAL-SARIF-SAST-INGESTION
type: structured-behaviour
title: "Ejecución nominal conforme de Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista"
status: active
illustrates:
  - UC-057-SARIF-SAST-INGESTION
covers-transition:
  lifecycle: LC-057-SARIF-SAST-INGESTION-LIFECYCLE
  transition: TR-057-PASS
given:
  - "un repositorio y entorno conformes para UC-057-SARIF-SAST-INGESTION"
when: "se ejecuta UC-057-SARIF-SAST-INGESTION con entradas y artefactos conformes"
then:
  - "la operación completa exitosamente y alcanza el estado conforme"
uses-terms:
  - TERM-057-SARIF-SAST-INGESTION
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-057-SARIF-SAST-INGESTION` y `FR-057-SARIF-SAST-INGESTION-001`.

## Límites

Cubre `TR-057-PASS` (`STATE-057-EVALUATING -> STATE-057-COMPLETED`) en `LC-057-SARIF-SAST-INGESTION-LIFECYCLE`.
