---
id: SB-026-FAIL-1-AGENT-NATIVE-CONFIGS
type: structured-behaviour
title: Detección de modificación no autorizada en archivo de reglas nativas
status: active
illustrates:
  - UC-026-AGENT-NATIVE-CONFIGS
covers-transition:
  lifecycle: LC-026-AGENT-NATIVE-CONFIGS-LIFECYCLE
  transition: TR-026-FAIL
given:
  - "un archivo de reglas nativas alterado manualmente en disco"
when: "se ejecuta la verificación de deriva de reglas"
then:
  - "se reporta la discrepancia de hash respecto al contenido canónico"
uses-terms:
  - TERM-026-AGENT-NATIVE-CONFIGS
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la detección y rechazo determinista ante condiciones de fallo en `UC-026-AGENT-NATIVE-CONFIGS` y `FR-026-AGENT-NATIVE-CONFIGS-001`.

## Límites

Cubre `TR-026-FAIL` (`STATE-026-EVALUATING -> STATE-026-FAILED`) en `LC-026-AGENT-NATIVE-CONFIGS-LIFECYCLE`.
