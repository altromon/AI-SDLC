---
id: CHG-068-LANGUAGE-AGNOSTIC-TEST-STACK
type: spec-change-proposal
title: "Language-Agnostic Test Stack Alignment"
status: proposed
author: "agent-system-architect"
citations:
  - id: UC-068-LANGUAGE-AGNOSTIC-TEST-STACK
    digest: sha256:0348c936c30ea13f851c41b445aa91f2419761e12f3588b1c8ae14849444a2a4
    comment: Citación de use-case (Language-Agnostic Test Stack Detection, Polyglot Web E2E Driver Signatures, and Single-Runtime QA Discipline)
  - id: FR-068-LANGUAGE-AGNOSTIC-TEST-STACK-001
    digest: sha256:70e11b08cdb306bf6db2bea1368d9af5532fc7f3819ff31965a345f17142cd47
    comment: Requerimiento derivado de UC-068-LANGUAGE-AGNOSTIC-TEST-STACK
pdac-scope: cited
---

# Propuesta de Cambio: CHG-068-LANGUAGE-AGNOSTIC-TEST-STACK

## 1. Motivación y Alcance
Eliminar el sesgo implícito hacia Node.js/TypeScript en la detección de stack de pruebas, la verificación de drivers Web E2E y las directivas de agentes QA:
1. **Detección recursiva acotada y consciente de configuración en Fase 0** en `packages/cli/src/commands/check.ts` (`detectDefaultScaffoldLanguage`), eliminando el fallback silencioso a `'ts'` cuando no existe manifiesto Node/TS ni configuración explícita.
2. **Firmas políglotas de drivers Web E2E** en `packages/core/src/verifiers/test-discovery.ts` (`MODALITY_DRIVER_SIGNATURES.web`) cubriendo Playwright en C#, Python, Go, Rust y JS/TS de manera uniforme.
3. **Disciplina QA de runtime único** en `.agent/agents/agent-qa-engineer.md`, `.agent/rules/ai-sdlc-testing.md` y sus plantillas generadoras en `packages/core/src/init/agent-templates.ts` (sincronizadas vía `aisdlc sync`), prohibiendo introducir runtimes secundarios salvo aprobación explícita mediante ADR.

## 2. Dependencias Externas Evaluadas
- Ninguna dependencia externa nueva requerida. Todo se implementa con módulos nativos de Node.js y utilidades existentes en `@aisdlc/core` y `@aisdlc/cli`, 100% conforme con `license-policy.yaml`.
