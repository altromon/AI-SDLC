---
id: SB-045-NOMINAL-PDAC-SCHEMA-FAIL-CLOSED
type: structured-behaviour
title: "Ejecución nominal conforme de pdac-schema-fail-closed"
status: active
illustrates:
  - UC-083-PDAC-V03-CORE
covers-transition:
  lifecycle: LC-083-PDAC-LIFECYCLE
  transition: TR-ACCEPT
given:
  - "un repositorio y entorno conformes para FR-045-PDAC-SCHEMA-FAIL-CLOSED-001"
when: "se valida FR-045-PDAC-SCHEMA-FAIL-CLOSED-001 con artefactos conformes"
then:
  - "la validación de FR-045-PDAC-SCHEMA-FAIL-CLOSED-001 finaliza con éxito"
uses-terms:
  - TERM-083-PDAC-DIGEST
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `FR-045-PDAC-SCHEMA-FAIL-CLOSED-001` bajo `UC-083-PDAC-V03-CORE`.

## Límites

Cubre `TR-ACCEPT` en `LC-083-PDAC-LIFECYCLE`.
