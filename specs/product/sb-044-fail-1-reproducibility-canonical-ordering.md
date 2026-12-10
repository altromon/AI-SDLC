---
id: SB-044-FAIL-1-REPRODUCIBILITY-CANONICAL-ORDERING
type: structured-behaviour
title: "Rechazo determinista en reproducibility-canonical-ordering"
status: active
illustrates:
  - UC-083-PDAC-V03-CORE
covers-transition:
  lifecycle: LC-083-PDAC-LIFECYCLE
  transition: TR-REJECT
given:
  - "un entorno con violación determinista para FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001"
when: "se valida FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001 con entradas inválidas"
then:
  - "la validación de FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001 falla de forma determinista"
uses-terms:
  - TERM-083-PDAC-DIGEST
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001` bajo `UC-083-PDAC-V03-CORE`.

## Límites

Cubre `TR-REJECT` en `LC-083-PDAC-LIFECYCLE`.
