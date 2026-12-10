---
id: SB-030-NOMINAL-INIT-AGENT-SCAFFOLDING
type: structured-behaviour
title: Inicialización limpia de repositorio con reglas para Cursor y Antigravity
status: active
illustrates:
  - UC-030-INIT-AGENT-SCAFFOLDING
covers-transition:
  lifecycle: LC-030-INIT-AGENT-SCAFFOLDING-LIFECYCLE
  transition: TR-030-PASS
given:
  - "un directorio vacío de proyecto"
when: "se ejecuta el comando \"aisdlc init\""
then:
  - "se crean \".cursorrules\", \".gemini/rules\", las carpetas canónicas y las políticas base"
uses-terms:
  - TERM-030-INIT-AGENT-SCAFFOLDING
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-030-INIT-AGENT-SCAFFOLDING` y `FR-030-INIT-AGENT-SCAFFOLDING-001`.

## Límites

Cubre `TR-030-PASS` (`STATE-030-EVALUATING -> STATE-030-COMPLETED`) en `LC-030-INIT-AGENT-SCAFFOLDING-LIFECYCLE`.
