---
id: SB-051B-FAIL-1-GHERKIN-POLYGLOT-SCAFFOLD
type: structured-behaviour
title: "Rechazo determinista en Polyglot Gherkin Step Definition Scaffolding CLI (aisdlc gherkin scaffold)"
status: active
illustrates:
  - UC-070-BDD-STEP-LANGUAGE-SYNC
covers-transition:
  lifecycle: LC-070-BDD-STEP-LANGUAGE-SYNC-LIFECYCLE
  transition: TR-070-FAIL
given:
  - "un entorno con violación determinista para FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001"
when: "se valida FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001 con entradas inválidas"
then:
  - "la validación de FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001 falla de forma determinista"
uses-terms:
  - TERM-070-BDD-STEP-LANGUAGE-SYNC
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001` bajo `UC-070-BDD-STEP-LANGUAGE-SYNC`.

## Límites

Cubre `TR-070-FAIL` en `LC-070-BDD-STEP-LANGUAGE-SYNC-LIFECYCLE`.
