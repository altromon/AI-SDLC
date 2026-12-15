---
id: SB-026-NOMINAL-AGENT-NATIVE-CONFIGS
type: structured-behaviour
title: Generación y sincronización de reglas nativas para IDEs
status: active
illustrates:
  - UC-026-AGENT-NATIVE-CONFIGS
covers-transition:
  lifecycle: LC-026-AGENT-NATIVE-CONFIGS-LIFECYCLE
  transition: TR-026-PASS
given:
  - "un repositorio con directivas canónicas configuradas"
when: "se ejecuta la sincronización de configuraciones nativas de agentes"
then:
  - "se generan los archivos de reglas para Cursor y Antigravity con la cabecera canónica"
uses-terms:
  - TERM-026-AGENT-NATIVE-CONFIGS
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-026-AGENT-NATIVE-CONFIGS` y `FR-026-AGENT-NATIVE-CONFIGS-001`.

## Límites

Cubre `TR-026-PASS` (`STATE-026-EVALUATING -> STATE-026-COMPLETED`) en `LC-026-AGENT-NATIVE-CONFIGS-LIFECYCLE`.
