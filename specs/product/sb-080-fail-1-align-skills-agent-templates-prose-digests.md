---
id: SB-080-FAIL-1-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
type: structured-behaviour
title: "Rechazo determinista en Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration"
status: active
illustrates:
  - UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
covers-transition:
  lifecycle: LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE
  transition: TR-080-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS"
when: "se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS` y `FR-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-001`.

## Límites

Cubre `TR-080-FAIL` (`STATE-080-EVALUATING -> STATE-080-FAILED`) en `LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE`.
