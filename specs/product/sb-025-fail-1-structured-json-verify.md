---
id: SB-025-FAIL-1-STRUCTURED-JSON-VERIFY
type: structured-behaviour
title: Código de salida no-cero ante violaciones deterministas en modo JSON
status: active
illustrates:
  - UC-025-STRUCTURED-JSON-VERIFY
covers-transition:
  lifecycle: LC-025-STRUCTURED-JSON-VERIFY-LIFECYCLE
  transition: TR-025-FAIL
given:
  - "un repositorio con una violación determinista detectada"
when: "se ejecuta el comando de verificación con \"--json\""
then:
  - "el objeto JSON reporta el fallo y el proceso termina con código de salida 1"
uses-terms:
  - TERM-025-STRUCTURED-JSON-VERIFY
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-025-STRUCTURED-JSON-VERIFY` y `FR-025-STRUCTURED-JSON-VERIFY-001`.

## Límites

Cubre `TR-025-FAIL` (`STATE-025-EVALUATING -> STATE-025-FAILED`) en `LC-025-STRUCTURED-JSON-VERIFY-LIFECYCLE`.
