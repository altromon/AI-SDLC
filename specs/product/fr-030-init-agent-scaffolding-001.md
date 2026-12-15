---
id: FR-030-INIT-AGENT-SCAFFOLDING-001
type: functional-requirement
title: Scaffolding de Reglas Cursor y Antigravity en Comando Init
status: active
derived-from:
  - UC-030-INIT-AGENT-SCAFFOLDING
verification:
  - scenario-ref: SB-030-NOMINAL-INIT-AGENT-SCAFFOLDING
  - scenario-ref: SB-030-FAIL-1-INIT-AGENT-SCAFFOLDING
uses-terms:
  - TERM-030-INIT-AGENT-SCAFFOLDING
---

## Requisito

El comando `aisdlc init` DEBE generar el andamiaje completo para la gobernanza de agentes de IA, incluyendo la creación de archivos de reglas para Cursor (`.cursorrules`) y Google Antigravity (`.gemini/rules`), así como las carpetas canónicas de artefactos y políticas de gobernanza de software.

## Justificación

Formaliza `UC-030-INIT-AGENT-SCAFFOLDING` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
