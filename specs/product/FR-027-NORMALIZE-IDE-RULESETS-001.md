---
id: FR-027-NORMALIZE-IDE-RULESETS-001
type: functional-requirement
title: "normalize-ide-rulesets"
status: active
derived-from:
  - UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
verification:
  - scenario-ref: SB-027-NOMINAL-NORMALIZE-IDE-RULESETS
  - scenario-ref: SB-027-FAIL-1-NORMALIZE-IDE-RULESETS
uses-terms:
  - TERM-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
---

## Requisito

El sistema DEBE normalizar y sincronizar un conjunto canónico único de reglas de agentes entre Antigravity (.agent/rules/), Claude Code (CLAUDE.md), Cursor (.cursor/rules/) y GitHub Copilot (.github/copilot-instructions.md) sin deriva estructural.

## Justificación

Formaliza `FR-027-NORMALIZE-IDE-RULESETS-001` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) derivado de `UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS`.
