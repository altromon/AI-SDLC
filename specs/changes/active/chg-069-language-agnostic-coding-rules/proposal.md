---
id: CHG-069-LANGUAGE-AGNOSTIC-CODING-RULES
type: spec-change-proposal
title: "Language-Agnostic Coding Rules Detection and Verification"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-069-LANGUAGE-AGNOSTIC-CODING-RULES
    digest: sha256:b10317aa9952d9ea5541582c1a00cf0b3d824ff647fd19e5cb4924dd53a7a0d3
    comment: Citación de use-case (Detección recursiva y cumplimiento agnóstico al lenguaje de reglas estrictas de codificación)
  - id: FR-069-LANGUAGE-AGNOSTIC-CODING-RULES-001
    digest: sha256:15b1ca5a01b1e2b9fa5913dff9f57ebf825af413767de23d534e838ff4b1555d
    comment: Requerimiento derivado de UC-069-LANGUAGE-AGNOSTIC-CODING-RULES
pdac-scope: cited
---

# Propuesta de Cambio: CHG-069-LANGUAGE-AGNOSTIC-CODING-RULES

## 1. Motivación y Alcance
Actualmente:
1. `detectProjectStacks(targetDir)` en `packages/core/src/init/coding-rules-templates.ts` solo inspecciona el directorio raíz (`fs.readdirSync(targetDir)`), por lo que manifiestos en subdirectorios anidados (`src/App/App.csproj`, `services/api/go.mod`, `crates/core/Cargo.toml`, `backend/pom.xml`, `frontend/tsconfig.json`) no son detectados durante `aisdlc init` ni en verificación.
2. `MigrationService.discoverGovernedFiles(root)` en `packages/core/src/migrate/service.ts` no evalúa ni despliega archivos de reglas estrictas faltantes para stacks detectados tras una inicialización en Fase 0.
3. `collectCodingRulesBypassViolations(rootDir)` en `packages/core/src/verifiers/coding-rules-bypass.ts` retorna `[]` silenciosamente si no existen `Directory.Build.props` ni `tsconfig.strict.json`, omitiendo por completo los otros 8 stacks de `CodingRuleStack` y permitiendo que proyectos sin sus reglas estrictas superen `aisdlc verify friction`, `aisdlc verify all` y `aisdlc check`.

Este incremento (`profile: minor`) extiende `detectProjectStacks` con recorrido recursivo acotado (`maxDepth = 3`), añade el helper `getRequiredCodingRulesFiles(stack)`, integra el despliegue de reglas faltantes en `aisdlc migrate`, y habilita la verificación obligatoria y agnóstica al lenguaje `[CODING-RULES-MISSING]` en `collectCodingRulesBypassViolations(rootDir)` (además de dogfooding de `tsconfig.strict.json` y `eslint.config.mjs` en la raíz de `AI-SDLC`).

## 2. Dependencias Externas Evaluadas
- No se introducen nuevas dependencias externas (`node:fs` y `node:path` estándar). Cumplimiento verificado con `license-policy.yaml`.
