---
id: SB-080-NOMINAL-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
type: structured-behaviour
title: "Ejecución nominal conforme de Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration"
status: active
illustrates:
  - UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
covers-transition:
  lifecycle: LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE
  transition: TR-080-PASS
given:
  - "un repositorio y entorno conformes para UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS"
when: "se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con entradas y artefactos conformes"
then:
  - "la operación completa exitosamente y alcanza el estado conforme"
uses-terms:
  - TERM-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS` y `FR-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-001`.

## Límites

Cubre `TR-080-PASS` (`STATE-080-EVALUATING -> STATE-080-COMPLETED`) en `LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE`.
