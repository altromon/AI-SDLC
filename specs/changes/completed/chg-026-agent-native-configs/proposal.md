---
id: CHG-026-AGENT-NATIVE-CONFIGS
type: spec-change-proposal
title: "agent-native-configs"
status: applied
author: "agent-developer / human-dev"
citations:
  - id: FR-026-AGENT-NATIVE-CONFIGS-001
    digest: sha256:f761025e4059eefe7e5d2b2762bb1ebef5d16961806c802c2c37ac693f2f3ca9
    comment: Requerimiento funcional canónico asociado (Génesis CHG-026-AGENT-NATIVE-CONFIGS)
pdac-scope: cited
---

# Propuesta de Cambio: CHG-026-AGENT-NATIVE-CONFIGS

## 1. Motivación y Alcance
Incorporar archivos de configuración y reglas de contexto estándar en el repositorio para que los entornos de agentes de IA (Cursor, Claude Code, GitHub Copilot y Google Antigravity / Gemini CLI) carguen y sincronicen automáticamente las directrices canónicas de `process/09_agent_protocols.md`, los 5 mandamientos inquebrantables, la jerarquía Git de 4 tiers y los Quality Gates deterministas.

## 2. Dependencias Externas Evaluadas
- Cero dependencias externas adicionales introducidas. Se apoya en la infraestructura existente de pruebas (`vitest`).
