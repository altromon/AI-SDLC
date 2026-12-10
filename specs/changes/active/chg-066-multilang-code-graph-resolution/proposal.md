---
id: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
type: spec-change-proposal
title: "Multi-Language Code Graph Symbol and Edge Resolution"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
    digest: sha256:f08675d2a100e9a31ce854a0dcef0a8f425cf98097e550d272ba8a4f54f03942
    comment: Citación de use-case (Multi-Language Code Graph Symbol & Edge Resolution)
  - id: FR-066-MULTILANG-GRAPH-RESOLUTION-001
    digest: sha256:560db345ff073a5ef6412eda9395e5cbadd41cc4b6fc1f64df676786bb645524
    comment: Requerimiento derivado de UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
  - id: CMP-065-CODE-GRAPH-CONTEXT-ENGINE
    digest: sha256:a6015aff35c90e2330621fc111871b0d070e350573d01f7418ef0c62cbc24984
    comment: Componente de arquitectura hexagonal extendido para resolución multi-lenguaje
pdac-scope: cited
---

# Propuesta de Cambio: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION

## 1. Motivación y Alcance
El motor de Code Graph (`CMP-065-CODE-GRAPH-CONTEXT-ENGINE`) actualmente resuelve únicamente importaciones relativas de TypeScript/JavaScript en `resolveImportToNodePath` y presenta omisiones en la extracción de símbolos e importaciones intra-repositorio para Python, Go, Rust, C/C++, Java y C#. Como consecuencia, `DefaultCodeGraphService.query(..., 1)` y `TaskContextPacker` devuelven aristas vacías o símbolos incompletos en repositorios políglotas.

Este cambio (`CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION`) extiende `CMP-065-CODE-GRAPH-CONTEXT-ENGINE` para entregar resolución precisa de símbolos y aristas inter-archivo en las 7 familias de lenguajes soportadas (TS/JS, Python, Go, Rust, C/C++, Java, C#):
1. **Extracción nativa y fallback precisa (`TSK-066001`, `TSK-066002`)**:
   - `PythonGraphAdapter`: preservar los puntos iniciales de `ast.ImportFrom.level` (incluyendo `from . import foo` donde `node.module is None`).
   - `RustGraphAdapter` y `GoGraphAdapter`: extraer declaraciones intra-repositorio (`mod`/`pub mod`, `use` agrupados `crate::a::{b, c}`, bloques `import (...)` en Go fallback).
   - `PolyglotFallbackAdapter`: clasificar `type Name struct/interface` en Go con visibilidad PascalCase, soportar modificadores múltiples (`sealed`/`abstract`/`static`/`partial`/`final`), `pub(crate)`/`pub(super)` en Rust, clases en la misma línea tras `namespace` y visibilidad `exported` fiel al lenguaje.
2. **Resolución modular multi-lenguaje y clasificación de aristas (`TSK-066003`)**:
   - Extraer `packages/core/src/code-graph/import-resolver.ts` con helpers modulares por lenguaje (`<= 40` líneas por función, `CC <= 10`) y confinamiento estricto FS-Jail (`SEC-REQ-065-CODE-GRAPH-FS-JAIL-001`) invocados desde `code-graph-service.ts`.
   - Emitir `kind` exacto por arista (`'import' | 'include' | 're-export'`).
3. **Verificación integral (`TSK-066004`)**:
   - Pruebas multi-archivo end-to-end en `packages/core/tests/` y step definitions BDD para las 7 familias de lenguajes.

## 2. Dependencias Externas Evaluadas
- **Ninguna**: no se incorporan nuevas dependencias externas ni paquetes npm; se reutilizan únicamente módulos estándar de Node.js y el compilador TypeScript ya aprobado en `license-policy.yaml`.
