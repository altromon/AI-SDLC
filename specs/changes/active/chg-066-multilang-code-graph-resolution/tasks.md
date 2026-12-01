---
id: TSK-PLAN-CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
type: task-plan
change-id: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
title: 'Desglose de Tareas Verificables: Multi-Language Code Graph Symbol and Edge Resolution'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 4
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-066001
    title: Corregir extracción intra-repositorio en PythonGraphAdapter, RustGraphAdapter y GoGraphAdapter
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- tests/language-graph-adapters.spec.ts
    assigned-to: agent-developer
    status: COMPLETED
    files-touched:
      - packages/core/src/code-graph/adapters/python-graph-adapter.ts
      - packages/core/src/code-graph/adapters/rust-graph-adapter.ts
      - packages/core/src/code-graph/adapters/go-graph-adapter.ts
    implements-components: &comp_065
      - CMP-065-CODE-GRAPH-CONTEXT-ENGINE
    satisfies-requirements: &req_066
      - FR-066-MULTILANG-GRAPH-RESOLUTION-001
  - id: TSK-066002
    title: Corregir clasificación de símbolos, modificadores y visibilidad en PolyglotFallbackAdapter
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- tests/language-graph-adapters.spec.ts
    assigned-to: agent-developer
    status: COMPLETED
    files-touched:
      - packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts
    implements-components: *comp_065
    satisfies-requirements: *req_066
  - id: TSK-066003
    title: Implementar resolveImportTarget multi-lenguaje modular con FS-Jail y clasificación de kind de arista
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- tests/code-graph-service.spec.ts
    assigned-to: agent-developer
    status: COMPLETED
    files-touched:
      - packages/core/src/code-graph/import-resolver.ts
      - packages/core/src/code-graph/code-graph-service.ts
      - packages/core/src/code-graph/types.ts
      - packages/core/src/code-graph/cache/fs-code-graph-cache.ts
      - packages/core/src/code-graph/adapters/typescript-graph-adapter.ts
      - packages/core/src/code-graph/adapters/cpp-graph-adapter.ts
    implements-components: *comp_065
    satisfies-requirements: *req_066
  - id: TSK-066004
    title: Añadir pruebas end-to-end y BDD para las 7 familias de lenguajes en Code Graph
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm --filter @aisdlc/core test -- tests/code-graph-service.spec.ts tests/language-graph-adapters.spec.ts && pnpm test
    assigned-to: agent-developer
    status: COMPLETED
    files-touched:
      - packages/core/tests/code-graph-service.spec.ts
      - packages/core/tests/language-graph-adapters.spec.ts
      - tests/steps/fr-066-multilang-graph-resolution-001.steps.ts
      - tests/steps/spec-chg-066-multilang-code-graph-resolution.steps.ts
    implements-components: *comp_065
    satisfies-requirements: *req_066
supersedes: null
superseded-by: null
---

# Desglose de Tareas Verificables: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION

## 1. Matriz de Clasificación de Autonomía y Supervisión Humana

| Modo de Autonomía | Semáforo | Criterio de Activación | Comportamiento del Agente y del Humano |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Riesgo bajo, tarea aislada y bien especificada con pruebas inmediatas. | **Plan + Ejecución Autónoma**. El agente genera el plan y escribe el código sin interrupción. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | Riesgo medio, cambios en arquitectura, contratos de API o reglas críticas. | **Revisión Obligatoria de Plan**. El agente diseña el plan detallado y espera aprobación humana. |
| **`AMBIGUOUS`** | 🟠 | Requisitos vagos, criterios incompletos o conflicto de lógica de negocio. | **Bloqueada para Implementación**. Requiere clarificación previa con el usuario. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Riesgo crítico (migraciones destructivas de DB, claves criptográficas, infra). | **Prohibida la Ejecución Autónoma**. Ejecución directa humana. |

---

## 2. Plan Detallado de Tareas y Criterios de Verificación

### Fase 1: Extracción Nativa Python, Rust y Go (`TSK-066001`)
- **ID**: `TSK-066001`
- **Modo**: `AUTONOMOUS` 🟢
- **Componentes**: `CMP-065-CODE-GRAPH-CONTEXT-ENGINE`
- **Requisitos**: `FR-066-MULTILANG-GRAPH-RESOLUTION-001`
- **Archivos**:
  - `packages/core/src/code-graph/adapters/python-graph-adapter.ts`
  - `packages/core/src/code-graph/adapters/rust-graph-adapter.ts`
  - `packages/core/src/code-graph/adapters/go-graph-adapter.ts`
- **Descripción**: Preservar los puntos de `ast.ImportFrom.level` y manejar `node.module is None` en `PythonGraphAdapter` (p. ej. `from . import foo`), además de extraer importaciones intra-repositorio en `RustGraphAdapter` (`mod`/`pub mod`, `use` agrupados `crate::a::{b, c}`) y `GoGraphAdapter` (bloques `import (...)`) mediante escaneo lineal por línea / máquina de estados y patrones sin cuantificadores anidados con límite `MAX_LINE_CHARS = 4096` (resistente a ReDoS).
- **Verificación**: `pnpm --filter @aisdlc/core test -- tests/language-graph-adapters.spec.ts`

### Fase 2: Clasificación y Visibilidad en Fallback Políglota (`TSK-066002`)
- **ID**: `TSK-066002`
- **Modo**: `AUTONOMOUS` 🟢
- **Componentes**: `CMP-065-CODE-GRAPH-CONTEXT-ENGINE`
- **Requisitos**: `FR-066-MULTILANG-GRAPH-RESOLUTION-001`
- **Archivos**:
  - `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`
- **Descripción**: Corregir `PolyglotFallbackAdapter` para Go (`type Name struct/interface` con visibilidad PascalCase), clases multi-modificador (`sealed`/`abstract`/`static`/`partial`/`final`), visibilidad Rust (`pub(crate)`/`pub(super)`), clases en la misma línea tras `namespace` y visibilidad `exported` fiel al lenguaje, utilizando expresiones regulares lineales sin cuantificadores anidados y guarda `MAX_LINE_CHARS = 4096`. Incluir prueba `@security` / `@boundary` en `tests/language-graph-adapters.spec.ts` verificando ejecución en tiempo lineal sobre entradas minificadas o adversariales.
- **Verificación**: `pnpm --filter @aisdlc/core test -- tests/language-graph-adapters.spec.ts`

### Fase 3: Resolución Modular Multi-Lenguaje y Kind de Arista (`TSK-066003`)
- **ID**: `TSK-066003`
- **Modo**: `AUTONOMOUS` 🟢
- **Componentes**: `CMP-065-CODE-GRAPH-CONTEXT-ENGINE`
- **Requisitos**: `FR-066-MULTILANG-GRAPH-RESOLUTION-001`
- **Archivos**:
  - `packages/core/src/code-graph/import-resolver.ts`
  - `packages/core/src/code-graph/code-graph-service.ts`
  - `packages/core/src/code-graph/types.ts`
  - `packages/core/src/code-graph/cache/fs-code-graph-cache.ts`
  - `packages/core/src/code-graph/adapters/typescript-graph-adapter.ts`
  - `packages/core/src/code-graph/adapters/cpp-graph-adapter.ts`
- **Descripción**: Implementar `resolveImportTarget` en `import-resolver.ts` (funciones `<= 40` líneas, `CC <= 10`) integrado con `code-graph-service.ts` para las 7 familias de lenguajes operando estrictamente sobre el mapa en memoria `nodes` (prohibido `fs.readdirSync`/`fs.existsSync` durante BFS, con desempate lexicográfico determinista o resolución multi-destino en Go/C#). Aplicar FS-Jail (`SEC-REQ-065-CODE-GRAPH-FS-JAIL-001`): normalizar `\` -> `/` y rechazar `\0`, `..`, `/` inicial y `^[A-Za-z]:` antes de `path.posix.join` o `Object.hasOwn(nodes, ...)`; validar `assertConfinedPath` + `MAX_FILE_BYTES` en `go.mod`/`tsconfig.json` raíz (ignorando `extends`); usar `Object.create(null)` + `FORBIDDEN_PROTO_KEYS` + `Object.hasOwn` en `tsConfigPaths`. Emitir `reexports?: string[]` en `TypeScriptGraphAdapter` y clasificar `'include'` por lenguaje C/C++ sin colisiones, actualizando `CodeGraphDocument.version` a `'1.1'`.
- **Verificación**: `pnpm --filter @aisdlc/core test -- tests/code-graph-service.spec.ts`

### Fase 4: Pruebas End-to-End y Step Definitions BDD (`TSK-066004`)
- **ID**: `TSK-066004`
- **Modo**: `AUTONOMOUS` 🟢
- **Componentes**: `CMP-065-CODE-GRAPH-CONTEXT-ENGINE`
- **Requisitos**: `FR-066-MULTILANG-GRAPH-RESOLUTION-001`
- **Archivos**:
  - `packages/core/tests/code-graph-service.spec.ts`
  - `packages/core/tests/language-graph-adapters.spec.ts`
  - `tests/steps/fr-066-multilang-graph-resolution-001.steps.ts`
  - `tests/steps/spec-chg-066-multilang-code-graph-resolution.steps.ts`
- **Descripción**: Añadir pruebas multi-archivo end-to-end y step definitions BDD verificando `DefaultCodeGraphService.query(..., 1)` para las 7 familias de lenguajes, `kind` exactos (`'import' | 'include' | 're-export'`), invalidación de caché `'1.0'` -> `'1.1'`, pruebas `@security` / `@boundary` de ejecución lineal anti-ReDoS sobre entradas minificadas/adversariales en `PolyglotFallbackAdapter`/`GoGraphAdapter`/`RustGraphAdapter`, y rechazo FS-Jail/anti-prototype-pollution (`\0`, `..`, `/`, `C:\`, `__proto__`, `tsconfig.json` `extends`).
- **Verificación**: `pnpm --filter @aisdlc/core test -- tests/code-graph-service.spec.ts tests/language-graph-adapters.spec.ts && pnpm test`

---

## 3. Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-11-29 | agent-system-architect | Plan de tareas atómicas TSK-066001..TSK-066004 con cobertura 100% de FR-066 y CMP-065 | CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION |
