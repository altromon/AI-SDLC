---
id: SB-027-FAIL-1-NORMALIZE-IDE-RULESETS
type: structured-behaviour
title: "Rechazo determinista en normalize-ide-rulesets"
status: active
illustrates:
  - UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
covers-transition:
  lifecycle: LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE
  transition: TR-080-FAIL
given:
  - "un entorno con violación determinista para FR-027-NORMALIZE-IDE-RULESETS-001"
when: "se valida FR-027-NORMALIZE-IDE-RULESETS-001 con entradas inválidas"
then:
  - "la validación de FR-027-NORMALIZE-IDE-RULESETS-001 falla de forma determinista"
uses-terms:
  - TERM-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `FR-027-NORMALIZE-IDE-RULESETS-001` bajo `UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS`.

## Límites

Cubre `TR-080-FAIL` en `LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE`.
