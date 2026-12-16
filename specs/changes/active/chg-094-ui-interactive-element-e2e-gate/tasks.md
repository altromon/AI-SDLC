---
id: TSK-PLAN-CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
type: task-plan
change-id: CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
title: 'Desglose de Tareas Verificables: Exhaustive UI interactive-element E2E coverage enforcement in Quality Gate and agent-auditor'
version: 1.1.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 4
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-094-001
    title: 'Red Phase — Añadir pruebas unitarias y de contrato en rojo en packages/core/tests/ui-e2e-modality-gate.spec.ts (con cobertura unitaria directa 1:1 de todos los helpers exportados: stripUiMarkupComments, stripTestCommentsAndStrings, extractOpeningTags, isInteractiveOpeningTag, isDynamicAttributeValue, extractTestableElementGroup, extractInteractiveUiElements, hasInteractiveDriverAction, matchesElementIdentifier, evaluateUiComponentCoverage), pruebas de regresión para ADV-CHG-094-001..004, y aserciones de deriva de agent-auditor en packages/core/tests/agent-native-configs-drift.spec.ts'
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm vitest run packages/core/tests/ui-e2e-modality-gate.spec.ts packages/core/tests/agent-native-configs-drift.spec.ts
    assigned-to: agent-qa-engineer
    status: PENDING
    implements-components:
      - CMP-063-UI-E2E-MODALITY-GATE
    satisfies-requirements:
      - FR-063-UI-E2E-MODALITY-GATE-001
    implements-contracts:
      - stripTestCommentsAndStrings
      - extractInteractiveUiElements
      - hasInteractiveDriverAction
      - evaluateUiComponentCoverage
      - isUiComponentTested
      - auditUiComponents
  - id: TSK-094-002
    title: 'Green Phase — Implementar InteractiveUiElementGroup, InteractiveUiElementSummary, campos diagnósticos en UntestedUiComponentItem y verify_ui_interactive_elements en packages/core/src/types/index.ts; implementar los helpers lineales libres de ReDoS en packages/core/src/verifiers/test-discovery.ts (stripUiMarkupComments, stripTestCommentsAndStrings, extractOpeningTags con profundidad de llaves JSX y exclusión de genéricos, isInteractiveOpeningTag case-sensitive para controles PascalCase, isDynamicAttributeValue con interpolación Razor mid-string, extractTestableElementGroup con precedencia data-testid > id > AutomationProperties.AutomationId > x:Name > name > aria-label, extractInteractiveUiElements, INTERACTIVE_DRIVER_ACTIONS, hasInteractiveDriverAction, matchesElementIdentifier) con cobertura unitaria directa 1:1 y umbrales AST (CC <= 10, Cognitive <= 15, MI >= 50, LOC <= 40)'
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm vitest run packages/core/tests/ui-e2e-modality-gate.spec.ts
    assigned-to: agent-developer
    status: COMPLETED
    blocked-by:
      - TSK-094-001
    implements-components:
      - CMP-063-UI-E2E-MODALITY-GATE
    satisfies-requirements:
      - FR-063-UI-E2E-MODALITY-GATE-001
    implements-contracts:
      - stripTestCommentsAndStrings
      - extractInteractiveUiElements
      - hasInteractiveDriverAction
  - id: TSK-094-003
    title: 'Green Phase — Integrar verify_ui_interactive_elements: true por defecto en createDefaultQualityPolicy(), applyTestEnforcement(), evaluateUiComponentCoverage() (satisfacción por cualquier alias del grupo con matchesElementIdentifier y reporte de primaryId), isUiComponentTested() y auditUiComponents() en packages/core/src/verifiers/quality-gate.ts (manteniendo verifyQualityGate <= 40 LOC y 100% retrocompatibilidad para 0 elementos interactivos) y re-exportar todos los nuevos símbolos en packages/core/src/index.ts'
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm vitest run packages/core/tests/ui-e2e-modality-gate.spec.ts packages/core/tests/ui-component-enforcement.spec.ts
    assigned-to: agent-developer
    status: COMPLETED
    blocked-by:
      - TSK-094-002
    implements-components:
      - CMP-063-UI-E2E-MODALITY-GATE
    satisfies-requirements:
      - FR-063-UI-E2E-MODALITY-GATE-001
    implements-contracts:
      - evaluateUiComponentCoverage
      - isUiComponentTested
      - auditUiComponents
  - id: TSK-094-004
    title: 'Green & Verification Phase — Endurecer directivas bloqueantes de agent-auditor en packages/core/src/init/agent-templates.ts y process/09_agent_protocols.md, sincronizar configuraciones nativas de IDE (.agent/agents/agent-auditor.md, .claude/agents/agent-auditor.md, .claude/skills/agent-auditor/SKILL.md, .cursor/rules/agent-auditor.mdc, .github/agents/agent-auditor.agent.md) y validar pnpm test, pnpm run typecheck y pnpm run verify:all sin bump SemVer'
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: quality-gate
      command-or-criteria: pnpm vitest run packages/core/tests/agent-native-configs-drift.spec.ts && pnpm test && pnpm run typecheck && pnpm run verify:all
    assigned-to: agent-developer
    status: COMPLETED
    blocked-by:
      - TSK-094-003
    implements-components:
      - CMP-063-UI-E2E-MODALITY-GATE
    satisfies-requirements:
      - FR-063-UI-E2E-MODALITY-GATE-001
    implements-contracts:
      - auditUiComponents
supersedes: null
superseded-by: null
---

# Desglose de Tareas Verificables: CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE

## 1. Matriz de Clasificación de Autonomía y Supervisión Humana

| Modo de Autonomía | Semáforo | Criterio de Activación | Comportamiento del Agente y del Humano |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Riesgo bajo, tarea aislada y bien especificada con pruebas inmediatas. | **Plan + Ejecución Autónoma**. El agente genera el plan y escribe el código sin interrupción. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | Riesgo medio, cambios en arquitectura, contratos de API o reglas críticas. | **Revisión Obligatoria de Plan**. El agente diseña el plan detallado y espera aprobación humana. |
| **`AMBIGUOUS`** | 🟠 | Requisitos vagos, criterios incompletos o conflicto de lógica de negocio. | **Bloqueada para Implementación**. Requiere clarificación previa con el usuario. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Riesgo crítico (migraciones destructivas de DB, claves criptográficas, infra). | **Prohibida la Ejecución Autónoma**. Ejecución directa humana. |

---

## 2. Plan Detallado de Tareas y Criterios de Verificación

### Fase 1: Pruebas Unitarias 1:1, PoCs Adversarios y Deriva en Rojo (`TSK-094-001`)
- **ID**: `TSK-094-001`
- **Componente**: `CMP-063-UI-E2E-MODALITY-GATE`
- **Requisitos Cubiertos**: `FR-063-UI-E2E-MODALITY-GATE-001`
- **Contratos Cubiertos**: `stripTestCommentsAndStrings`, `extractInteractiveUiElements`, `hasInteractiveDriverAction`, `evaluateUiComponentCoverage`, `isUiComponentTested`, `auditUiComponents`
- **Asignado a**: `agent-qa-engineer`
- **Descripción**: Añadir pruebas unitarias en rojo en `packages/core/tests/ui-e2e-modality-gate.spec.ts` cubriendo directamente cada helper exportado (`stripUiMarkupComments`, `stripTestCommentsAndStrings`, `extractOpeningTags`, `isInteractiveOpeningTag`, `isDynamicAttributeValue`, `extractTestableElementGroup`, `extractInteractiveUiElements`, `hasInteractiveDriverAction`, `matchesElementIdentifier`, `evaluateUiComponentCoverage` — satisfaciendo `require_function_unit_tests: true`), además de escenarios para `ADV-CHG-094-001` (spoofing en literales de cadena vs YAML Maestro), `ADV-CHG-094-002` (grupos de alias multi-atributo y precedencia `data-testid > id > AutomationProperties.AutomationId > x:Name > name > aria-label`), `ADV-CHG-094-003` (JSX `=>`, comentarios `{/* ... */}`, genéricos `Array<Button>`/`List<Select>`, `<table>` HTML vs `<Table>`), `ADV-CHG-094-004` (interpolación Razor mid-string `@item.Id` y coincidencia boundary-aware), retrocompatibilidad con 0 elementos interactivos, opt-out `verify_ui_interactive_elements: false`, step definitions en `tests/steps/spec-chg-094-ui-interactive-element-e2e-gate.steps.ts`, y aserciones de deriva de `agent-auditor` en `packages/core/tests/agent-native-configs-drift.spec.ts`.
- **Modo**: `AUTONOMOUS` 🟢
- **Verificación**: `pnpm vitest run packages/core/tests/ui-e2e-modality-gate.spec.ts packages/core/tests/agent-native-configs-drift.spec.ts`

### Fase 2: Extracción Estática Segura y Acciones E2E sin Spoofing (`TSK-094-002`)
- **ID**: `TSK-094-002`
- **Componente**: `CMP-063-UI-E2E-MODALITY-GATE`
- **Requisitos Cubiertos**: `FR-063-UI-E2E-MODALITY-GATE-001`
- **Contratos Cubiertos**: `stripTestCommentsAndStrings`, `extractInteractiveUiElements`, `hasInteractiveDriverAction`
- **Asignado a**: `agent-developer`
- **Descripción**: Extender `packages/core/src/types/index.ts` (`InteractiveUiElementGroup`, `InteractiveUiElementSummary`, `UntestedUiComponentItem`, `QualityPolicy.verify_ui_interactive_elements`, `QualityGateOptions.verifyUiInteractiveElements`) e implementar los helpers lineales en `packages/core/src/verifiers/test-discovery.ts` (`stripUiMarkupComments`, `stripTestCommentsAndStrings`, `extractOpeningTags`, `isInteractiveOpeningTag`, `isDynamicAttributeValue`, `extractTestableElementGroup`, `extractInteractiveUiElements`, `INTERACTIVE_DRIVER_ACTIONS`, `hasInteractiveDriverAction`, `matchesElementIdentifier`) respetando `CC <= 10`, `Cognitive <= 15`, `MI >= 50`, `LOC <= 40` y asegurando que cada helper tenga prueba unitaria directa (`require_function_unit_tests: true`).
- **Modo**: `AUTONOMOUS` 🟢
- **Verificación**: `pnpm vitest run packages/core/tests/ui-e2e-modality-gate.spec.ts`

### Fase 3: Integración en `quality-gate.ts` y Re-exportación Pública (`TSK-094-003`)
- **ID**: `TSK-094-003`
- **Componente**: `CMP-063-UI-E2E-MODALITY-GATE`
- **Requisitos Cubiertos**: `FR-063-UI-E2E-MODALITY-GATE-001`
- **Contratos Cubiertos**: `evaluateUiComponentCoverage`, `isUiComponentTested`, `auditUiComponents`
- **Asignado a**: `agent-developer`
- **Descripción**: Activar `verify_ui_interactive_elements: true` en `createDefaultQualityPolicy()`, soportar la clave en `applyTestEnforcement()`, implementar `evaluateUiComponentCoverage()` (verificando al menos un alias por grupo mediante `matchesElementIdentifier()` y reportando solo `primaryId` en `untestedElements`) e integrarlo en `isUiComponentTested()` y `auditUiComponents()` en `packages/core/src/verifiers/quality-gate.ts` (manteniendo `verifyQualityGate() <= 40 LOC` y 100% retrocompatibilidad para componentes con 0 elementos interactivos), re-exportando todos los nuevos símbolos en `packages/core/src/index.ts`.
- **Modo**: `AUTONOMOUS` 🟢
- **Verificación**: `pnpm vitest run packages/core/tests/ui-e2e-modality-gate.spec.ts packages/core/tests/ui-component-enforcement.spec.ts`

### Fase 4: Endurecimiento de `agent-auditor`, Sincronización IDE y Verificación Global (`TSK-094-004`)
- **ID**: `TSK-094-004`
- **Componente**: `CMP-063-UI-E2E-MODALITY-GATE`
- **Requisitos Cubiertos**: `FR-063-UI-E2E-MODALITY-GATE-001`
- **Contratos Cubiertos**: `auditUiComponents`
- **Asignado a**: `agent-developer`
- **Descripción**: Actualizar la plantilla de `agent-auditor` en `packages/core/src/init/agent-templates.ts` y `process/09_agent_protocols.md` para emitir `[BLOCKING_DEFECT]` ante tests *smoke-only* o controles interactivos sin cobertura E2E de Happy Path, Sad Path, Boundary Values y los 4 estados UI (`Loading`, `Empty`, `Error`, `Nominal`), sincronizar las configuraciones nativas de IDE (`.agent/agents/agent-auditor.md`, `.claude/agents/agent-auditor.md`, `.claude/skills/agent-auditor/SKILL.md`, `.cursor/rules/agent-auditor.mdc`, `.github/agents/agent-auditor.agent.md`) y verificar `pnpm test`, `pnpm run typecheck` y `pnpm run verify:all` sin modificar versiones SemVer.
- **Modo**: `AUTONOMOUS` 🟢
- **Verificación**: `pnpm vitest run packages/core/tests/agent-native-configs-drift.spec.ts && pnpm test && pnpm run typecheck && pnpm run verify:all`

---

## 3. Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-16 | agent-system-architect | Plan atómico de 4 tareas `AUTONOMOUS` con trazabilidad 100% a `CMP-063-UI-E2E-MODALITY-GATE` y `FR-063-UI-E2E-MODALITY-GATE-001` | CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE |
| **1.1.0** | 2026-12-16 | agent-system-architect | Incorporación de remediaciones Checkpoint 1 Ronda 1 (`ADV-CHG-094-001..004`, grupos de alias, cobertura unitaria 1:1 de helpers) | CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE |
