---
id: SB-027-FAIL-1-ENV-OUTPUT-JSON
type: structured-behaviour
title: Ignorar valores no JSON en variables de entorno de formato
status: active
illustrates:
  - UC-027-ENV-OUTPUT-JSON
covers-transition:
  lifecycle: LC-027-ENV-OUTPUT-JSON-LIFECYCLE
  transition: TR-027-FAIL
given:
  - "la variable de entorno \"AISDLC_OUTPUT\" establecida en un valor no reconocido"
when: "se ejecuta el comando de verificación sin flags de formato"
then:
  - "la salida mantiene el formato de texto legible por defecto"
uses-terms:
  - TERM-027-ENV-OUTPUT-JSON
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-027-ENV-OUTPUT-JSON` y `FR-027-ENV-OUTPUT-JSON-001`.

## Límites

Cubre `TR-027-FAIL` (`STATE-027-EVALUATING -> STATE-027-FAILED`) en `LC-027-ENV-OUTPUT-JSON-LIFECYCLE`.
