---
id: SB-059-NOMINAL-POLYGLOT-CLI-ORCHESTRATION
type: structured-behaviour
title: "Ejecución nominal conforme de Orquestación políglota de CLIs SAST nativos vía SARIF v2.1.0 e instalador interactivo de herramientas"
status: active
illustrates:
  - UC-059-POLYGLOT-CLI-ORCHESTRATION
covers-transition:
  lifecycle: LC-059-POLYGLOT-CLI-ORCHESTRATION-LIFECYCLE
  transition: TR-059-PASS
given:
  - "un repositorio y entorno conformes para UC-059-POLYGLOT-CLI-ORCHESTRATION"
when: "se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con entradas y artefactos conformes"
then:
  - "la operación completa exitosamente y alcanza el estado conforme"
uses-terms:
  - TERM-059-POLYGLOT-CLI-ORCHESTRATION
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-059-POLYGLOT-CLI-ORCHESTRATION` y `FR-059-POLYGLOT-CLI-ORCHESTRATION-001`.

## Límites

Cubre `TR-059-PASS` (`STATE-059-EVALUATING -> STATE-059-COMPLETED`) en `LC-059-POLYGLOT-CLI-ORCHESTRATION-LIFECYCLE`.
