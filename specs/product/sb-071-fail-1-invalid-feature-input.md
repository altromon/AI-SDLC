---
id: SB-071-FAIL-1-INVALID-FEATURE-INPUT
type: structured-behaviour
title: Rechazo explícito ante archivo .feature inexistente o malformado
status: draft
illustrates:
  - UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-071-POLYGLOT-GHERKIN-SCAFFOLD-LIFECYCLE
  transition: TR-071-REJECT-INVALID-FEATURE
given:
  - un archivo .feature inexistente o sin escenarios válidos
when: se invoca aisdlc gherkin scaffold para cs, go o rs
then:
  - el generador falla o rechaza la entrada sin escribir archivos de pasos corruptos
uses-terms:
  - TERM-071-POLYGLOT-GHERKIN-SCAFFOLD
---

## Intención

[COVERS: FAIL-1]
Verifica que entradas `.feature` inválidas no generan archivos de pasos corruptos.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX` y `TR-071-REJECT-INVALID-FEATURE`.
