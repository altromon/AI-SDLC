---
id: SB-027-NOMINAL-ENV-OUTPUT-JSON
type: structured-behaviour
title: Activación de formato JSON mediante AISDLC_OUTPUT o AISDLC_FORMAT
status: active
illustrates:
  - UC-027-ENV-OUTPUT-JSON
covers-transition:
  lifecycle: LC-027-ENV-OUTPUT-JSON-LIFECYCLE
  transition: TR-027-PASS
given:
  - "la variable de entorno \"AISDLC_FORMAT\" establecida en \"json\""
when: "se ejecuta un comando de verificación sin flags explícitos de formato"
then:
  - "la salida se emite en formato JSON válido"
uses-terms:
  - TERM-027-ENV-OUTPUT-JSON
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-027-ENV-OUTPUT-JSON` y `FR-027-ENV-OUTPUT-JSON-001`.

## Límites

Cubre `TR-027-PASS` (`STATE-027-EVALUATING -> STATE-027-COMPLETED`) en `LC-027-ENV-OUTPUT-JSON-LIFECYCLE`.
