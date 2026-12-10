---
id: SB-025-NOMINAL-STRUCTURED-JSON-VERIFY
type: structured-behaviour
title: Emisión de salida JSON válida en verificación conforme
status: active
illustrates:
  - UC-025-STRUCTURED-JSON-VERIFY
covers-transition:
  lifecycle: LC-025-STRUCTURED-JSON-VERIFY-LIFECYCLE
  transition: TR-025-PASS
given:
  - "un repositorio conforme con las compuertas de calidad"
when: "se ejecuta el comando de verificación con \"--json\""
then:
  - "la salida estándar es JSON válido sin códigos ANSI y con \"success\" en true"
uses-terms:
  - TERM-025-STRUCTURED-JSON-VERIFY
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-025-STRUCTURED-JSON-VERIFY` y `FR-025-STRUCTURED-JSON-VERIFY-001`.

## Límites

Cubre `TR-025-PASS` (`STATE-025-EVALUATING -> STATE-025-COMPLETED`) en `LC-025-STRUCTURED-JSON-VERIFY-LIFECYCLE`.
