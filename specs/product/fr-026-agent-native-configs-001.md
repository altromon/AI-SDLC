---
id: FR-026-AGENT-NATIVE-CONFIGS-001
type: functional-requirement
title: Generación y Sincronización de Reglas Nativas para Agentes IDE
status: active
derived-from:
  - UC-026-AGENT-NATIVE-CONFIGS
verification:
  - scenario-ref: SB-026-NOMINAL-AGENT-NATIVE-CONFIGS
  - scenario-ref: SB-026-FAIL-1-AGENT-NATIVE-CONFIGS
uses-terms:
  - TERM-026-AGENT-NATIVE-CONFIGS
---

## Requisito

El sistema DEBE generar y sincronizar archivos de configuración y reglas nativas para IDEs de inteligencia artificial (Cursor `.cursorrules` / `.cursor/rules/`, Google Antigravity / Gemini `.gemini/rules`) garantizando que los guardrails normativos se reflejen con fidelidad y detectando desviaciones no autorizadas mediante comparación de hashes deterministas.

## Justificación

Formaliza `UC-026-AGENT-NATIVE-CONFIGS` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
