---
id: SB-036-FAIL-1-QUALITY-BASELINE-RATCHET
type: structured-behaviour
title: Empeoramiento de métrica en función registrada en baseline bloquea el gate
status: active
illustrates:
  - UC-036-QUALITY-BASELINE-RATCHET
covers-transition:
  lifecycle: LC-036-QUALITY-BASELINE-RATCHET-LIFECYCLE
  transition: TR-036-FAIL
given:
  - "una función registrada en baseline con complejidad ciclomática 12"
when: "se modifica la función incrementando su complejidad a 15"
then:
  - "el motor detecta el empeoramiento métrico respecto al baseline"
  - "el Quality Gate rechaza el cambio con código de salida 1"
uses-terms:
  - TERM-036-QUALITY-BASELINE-RATCHET
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-036-QUALITY-BASELINE-RATCHET` y `FR-036-QUALITY-BASELINE-RATCHET-001`.

## Límites

Cubre `TR-036-FAIL` (`STATE-036-EVALUATING -> STATE-036-FAILED`) en `LC-036-QUALITY-BASELINE-RATCHET-LIFECYCLE`.
