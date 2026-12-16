---
id: CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
type: spec-change-proposal
title: "Exhaustive UI interactive-element E2E coverage enforcement in Quality Gate and agent-auditor"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-063-UI-E2E-MODALITY-GATE
    digest: sha256:9883aba86e0c62a14bac56b2b15050b7aada3268dfee3b3d8a52dad3e802ce4e
    comment: Citación de use-case (Verificación determinista de pruebas UI y E2E por modalidad (Web Playwright, Desktop FlaUI, Consola CLI/TUI y Mobile) en el Quality Gate)
  - id: FR-063-UI-E2E-MODALITY-GATE-001
    digest: sha256:0eef226d8136855f101908d6ecc4302d14ee0dee711b250b205ae60274835e62
    comment: Artefacto derivado de UC-063-UI-E2E-MODALITY-GATE
  - id: CMP-063-UI-E2E-MODALITY-GATE
    digest: sha256:3a636075ec06a93c90ad5e59dcbfa92c424449193e5b64d498536f2fac3ff56d
    comment: Componente arquitectónico del gate determinista políglota de pruebas UI y E2E por modalidad
pdac-scope: cited
---

# Propuesta de Cambio: CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE

## 1. Motivación y Alcance
Actualmente, `auditUiComponents()` e `isUiComponentTested()` en `@aisdlc/core` (`CMP-063-UI-E2E-MODALITY-GATE`) exigen que cada componente UI disponga de una prueba UI/E2E con referencia al componente y firma del driver de su modalidad (p. ej., `@playwright/test` + `page.goto()`). Sin embargo, una prueba *smoke* superficial (por ejemplo, `Page.GotoAsync()` + aserción de renderizado sin ninguna interacción real) puede pasar el Quality Gate incluso cuando el componente `.razor`, `.tsx`, `.vue`, `.svelte` o `.xaml` contiene múltiples botones, formularios, selectores, modales o entradas interactivas no ejercitadas.

Este cambio menor (`profile: minor`, **sin incremento de versión SemVer**) cierra esa brecha en dos frentes complementarios:
1. **Endurecimiento Determinista en `@aisdlc/core` (`CMP-063-UI-E2E-MODALITY-GATE`)**:
   - Extracción estática, pura y 100% offline de elementos UI interactivos (`extractInteractiveUiElements`) y sus identificadores explícitos verificables (`data-testid`, `id`, `name`, `aria-label`) para HTML/JSX/Vue/Svelte, Blazor/BootstrapBlazor y XAML/Desktop, además de bindings de eventos interactivos (`@onclick`, `onClick`, `@click`, `v-on:click`, `on:click`, etc.).
   - Verificación determinista de acciones interactivas reales del driver E2E (`hasInteractiveDriverAction`) sobre el contenido del test libre de comentarios, bloqueando tests *smoke* de solo navegación/render cuando el componente declara $\ge 1$ elemento interactivo.
   - Verificación por identificador explícito de cada elemento interactivo en el cuerpo limpio del test, reportando en `UntestedUiComponentItem` (`missingInteractiveActions`, `untestedElements`, `interactiveElementCount`) las carencias detectadas, con **100% de retrocompatibilidad** para componentes con 0 elementos interactivos y control configurable mediante `verify_ui_interactive_elements` (por defecto `true` en `createDefaultQualityPolicy()`).
2. **Endurecimiento de Directivas Bloqueantes en `agent-auditor`**:
   - Actualizar `packages/core/src/init/agent-templates.ts`, `process/09_agent_protocols.md` y las configuraciones sincronizadas por IDE (`.agent/agents/agent-auditor.md`, `.claude/agents/agent-auditor.md`, `.claude/skills/agent-auditor/SKILL.md`, `.cursor/rules/agent-auditor.mdc`, `.github/agents/agent-auditor.agent.md`) para exigir explícitamente a `agent-auditor` inspeccionar cada control interactivo de cada componente UI y emitir `[BLOCKING_DEFECT]` ante tests *smoke* o controles interactivos sin cobertura E2E de Happy Path, Sad Path, Boundary Values y los 4 estados UI (`Loading`, `Empty`, `Error`, `Nominal`).

## 2. Restricciones y Compatibilidad
- **Sin incremento de versión SemVer**: No se modifica `version` en `package.json` ni `.aisdlc.json`.
- **Retrocompatibilidad total**: Los componentes sin elementos interactivos (vistas de solo visualización o fixtures mínimos existentes) continúan pasando sin cambios.
- **Umbrales AST (`quality-policy.yaml`)**: Todas las funciones nuevas o modificadas cumplen `Cyclomatic Complexity <= 10`, `Cognitive Complexity <= 15`, `Maintainability Index >= 50` y `Lines <= 40` (manteniendo `verifyQualityGate()` en $\le 40$ LOC).

## 3. Dependencias Externas Evaluadas
- **Ninguna dependencia externa nueva**. Implementado íntegramente con TypeScript estándar y utilidades nativas de Node.js (`fs`, `path`), cumpliendo al 100% `license-policy.yaml`.
