---
id: SB-053-NOMINAL-CLI-MIGRATE
type: structured-behaviour
title: "Ejecución nominal conforme de Migración y sincronización automatizada y no destructiva de esquemas, plantillas y políticas (aisdlc migrate)"
status: active
illustrates:
  - UC-053-CLI-MIGRATE
covers-transition:
  lifecycle: LC-053-CLI-MIGRATE-LIFECYCLE
  transition: TR-053-PASS
given:
  - "un repositorio y entorno conformes para UC-053-CLI-MIGRATE"
when: "se ejecuta UC-053-CLI-MIGRATE con entradas y artefactos conformes"
then:
  - "la operación completa exitosamente y alcanza el estado conforme"
uses-terms:
  - TERM-053-CLI-MIGRATE
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-053-CLI-MIGRATE` y `FR-053-CLI-MIGRATE-001`.

## Límites

Cubre `TR-053-PASS` (`STATE-053-EVALUATING -> STATE-053-COMPLETED`) en `LC-053-CLI-MIGRATE-LIFECYCLE`.
