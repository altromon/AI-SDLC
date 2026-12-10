---
id: SB-077-FAIL-1-POLYGLOT-VERIFY-PARITY
type: structured-behaviour
title: "Rechazo determinista en Polyglot Parity for Traceability, Quality Gate, and Test Discovery Verifiers"
status: active
illustrates:
  - UC-077-POLYGLOT-VERIFY-PARITY
covers-transition:
  lifecycle: LC-077-POLYGLOT-VERIFY-PARITY-LIFECYCLE
  transition: TR-077-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-077-POLYGLOT-VERIFY-PARITY"
when: "se ejecuta UC-077-POLYGLOT-VERIFY-PARITY con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-077-POLYGLOT-VERIFY-PARITY
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-077-POLYGLOT-VERIFY-PARITY` y `FR-077-POLYGLOT-VERIFY-PARITY-001`.

## Límites

Cubre `TR-077-FAIL` (`STATE-077-EVALUATING -> STATE-077-FAILED`) en `LC-077-POLYGLOT-VERIFY-PARITY-LIFECYCLE`.
