---
id: SB-045-FAIL-1-PDAC-SCHEMA-FAIL-CLOSED
type: structured-behaviour
title: "Rechazo determinista en pdac-schema-fail-closed"
status: active
illustrates:
  - UC-083-PDAC-V03-CORE
covers-transition:
  lifecycle: LC-083-PDAC-LIFECYCLE
  transition: TR-REJECT
given:
  - "un entorno con violación determinista para FR-045-PDAC-SCHEMA-FAIL-CLOSED-001"
when: "se valida FR-045-PDAC-SCHEMA-FAIL-CLOSED-001 con entradas inválidas"
then:
  - "la validación de FR-045-PDAC-SCHEMA-FAIL-CLOSED-001 falla de forma determinista"
uses-terms:
  - TERM-083-PDAC-DIGEST
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `FR-045-PDAC-SCHEMA-FAIL-CLOSED-001` bajo `UC-083-PDAC-V03-CORE`.

## Límites

Cubre `TR-REJECT` en `LC-083-PDAC-LIFECYCLE`.
