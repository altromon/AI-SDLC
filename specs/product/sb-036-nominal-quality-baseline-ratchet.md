---
id: SB-036-NOMINAL-QUALITY-BASELINE-RATCHET
type: structured-behaviour
title: Repositorio con deuda técnica heredada pasa el gate con baseline activo
status: active
illustrates:
  - UC-036-QUALITY-BASELINE-RATCHET
covers-transition:
  lifecycle: LC-036-QUALITY-BASELINE-RATCHET-LIFECYCLE
  transition: TR-036-PASS
given:
  - "un repositorio con violaciones de complejidad preexistentes registradas en \"quality-baseline.json\""
when: "se ejecuta \"aisdlc verify quality\" en modo ratchet"
then:
  - "las violaciones registradas en el baseline son toleradas como advertencias"
  - "el veredicto del Quality Gate es satisfactorio con código de salida 0"
uses-terms:
  - TERM-036-QUALITY-BASELINE-RATCHET
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-036-QUALITY-BASELINE-RATCHET` y `FR-036-QUALITY-BASELINE-RATCHET-001`.

## Límites

Cubre `TR-036-PASS` (`STATE-036-EVALUATING -> STATE-036-COMPLETED`) en `LC-036-QUALITY-BASELINE-RATCHET-LIFECYCLE`.
