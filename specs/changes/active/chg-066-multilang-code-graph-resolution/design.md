---
id: DSG-CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
type: spec-design
change-id: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
title: "Diseño Técnico: Multi-Language Code Graph Symbol and Edge Resolution"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION"
architecture-component: "CMP-065-CODE-GRAPH-CONTEXT-ENGINE"
enclave: "SEC-ENC-DMZ"
status: draft
contracts:
  - packages/core/src/code-graph/types.ts
  - packages/core/src/code-graph/import-resolver.ts
  - packages/core/src/code-graph/cache/fs-code-graph-cache.ts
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

# Diseño Técnico: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION

## 1. Mapeo Arquitectónico y Enclave Zero Trust
`CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION` opera dentro de `CMP-065-CODE-GRAPH-CONTEXT-ENGINE` (subconjunto modular de `CMP-CORE` en el enclave `SEC-ENC-DMZ`) respetando estrictamente la Arquitectura Hexagonal:
- **Núcleo de Aplicación (`packages/core/src/code-graph/`)**:
  - `import-resolver.ts`: nuevo módulo de dominio puro que encapsula `resolveImportTarget` y resolvers especializados por familia de lenguaje (TS/JS, Python, Go, Rust, C/C++, Java, C#), manteniendo cada función `<= 40` líneas y complejidad ciclomática `CC <= 10`.
  - `code-graph-service.ts`: delega en `import-resolver.ts` durante el recorrido BFS acotado (`SEC-REQ-065-BOUNDED-GRAPH-TRAVERSAL-001`) y clasifica cada arista emitida con su `kind` exacto (`'import' | 'include' | 're-export'`).
- **Adaptadores de Salida (`packages/core/src/code-graph/adapters/`)**:
  - `python-graph-adapter.ts`: conserva los puntos iniciales de `ast.ImportFrom.level` y soporta `node.module is None` (p. ej. `from . import foo` -> `.foo`).
  - `rust-graph-adapter.ts` y `go-graph-adapter.ts`: extraen módulos e importaciones intra-repositorio (`mod`/`pub mod`, `use` agrupados `crate::a::{b, c}`, bloques `import (...)` en Go) mediante escaneo lineal por línea / máquina de estados y expresiones regulares sin cuantificadores anidados (libres de ReDoS), aplicando un límite de longitud por línea/bloque (`MAX_LINE_CHARS = 4096`).
  - `polyglot-fallback-adapter.ts`: corrige detección de `type Name struct/interface` en Go con visibilidad PascalCase, modificadores múltiples (`sealed`/`abstract`/`static`/`partial`/`final`), `pub(crate)`/`pub(super)` en Rust, clases en la misma línea tras `namespace` y visibilidad `exported` precisa, utilizando exclusivamente patrones lineales sin cuantificadores anidados con guarda `MAX_LINE_CHARS = 4096` por línea.
  - `typescript-graph-adapter.ts` y `cpp-graph-adapter.ts`: `TypeScriptGraphAdapter` emite `reexports?: string[]` separado de `imports` para declaraciones `export ... from` (evitando prefijos mágicos que colisionen con especificadores válidos); para C/C++ (`language === 'c' || language === 'cpp'`), `code-graph-service.ts` clasifica las aristas `#include` como `'include'` en función del lenguaje del nodo origen.
- **Confinamiento FS-Jail y Anti-Prototype-Pollution (`SEC-REQ-065-CODE-GRAPH-FS-JAIL-001`)**:
  - En `import-resolver.ts` y `code-graph-service.ts`, **antes** de cualquier `path.posix.join` o búsqueda `Object.hasOwn(nodes, candidate)`, toda ruta o especificador candidato debe normalizar `\` -> `/` y rechazar inmediatamente `\0`, segmentos `..`, `/` inicial y prefijos de unidad Windows (`^[A-Za-z]:`).
  - La lectura de manifiestos en raíz (`go.mod`, `tsconfig.json`) exige `assertConfinedPath(repoRoot, manifestRelPath)` y validación de tamaño `<= MAX_FILE_BYTES` previa a su lectura/parseo. Se prohíbe el recorrido no confinado de `tsconfig.json` `extends` (solo se procesa el `tsconfig.json` raíz).
  - El mapa `tsConfigPaths` debe construirse con `Object.create(null)`, filtrando claves contra `FORBIDDEN_PROTO_KEYS` (`__proto__`, `constructor`, `prototype`) y accediéndose únicamente con `Object.hasOwn` para prevenir Prototype Pollution (`CWE-1321`).
  - Se prohíben explícitamente los escaneos de directorio en disco (`fs.readdirSync`, `fs.existsSync`) durante el BFS en `import-resolver.ts`: todas las resoluciones (incluidas Go por directorio de paquete, Java y C# por namespace) operan estrictamente sobre el mapa en memoria `nodes`, aplicando desempate lexicográfico determinista (o resolución multi-destino ordenada) cuando un paquete Go o namespace C# contiene múltiples archivos.

## 2. Contratos de Datos e Interfaces
- `CodeGraphEdge.kind` (`packages/core/src/code-graph/types.ts`): `'import' | 're-export' | 'include'`.
- `CodeGraphNode.reexports?: readonly string[]` y `AdapterExtractResult.reexports?: string[]` (`packages/core/src/code-graph/types.ts`): canal tipado dedicado para `export ... from` en TypeScript/JS sin colisionar con `imports`.
- `CodeGraphDocument.version` (`packages/core/src/code-graph/types.ts`, `code-graph-service.ts`, `cache/fs-code-graph-cache.ts`): actualizado a `'1.1'` para invalidar limpiamente cachés `'1.0'` obsoletas que no incluyen `reexports` o símbolos/importaciones multi-lenguaje corregidos.
- `resolveImportToNodePath(fromPath, specifier, nodes, context?)`: firma compatible hacia atrás en `code-graph-service.ts` / `import-resolver.ts` que acepta contexto opcional de repositorio (p. ej. mapa de `go.mod` / `tsconfig.json` `paths` previamente cargados bajo FS-Jail) para resolver especificadores en memoria en O(1)/O(k) sin acceder al disco en cada arista del BFS.
- Descomposición modular en `import-resolver.ts` (`<= 40` líneas/función, `CC <= 10`):
  - `sanitizeRelativeCandidate(rawPath)` (normaliza `\` -> `/` y rechaza `\0`, `..`, `/` inicial, `^[A-Za-z]:` antes de `path.posix.join`)
  - `resolveTsJsImport(fromPath, specifier, nodes, tsConfigPaths?)`
  - `resolvePythonImport(fromPath, specifier, nodes)`
  - `resolveGoImport(specifier, nodes, goModulePrefix?)`
  - `resolveRustImport(fromPath, specifier, nodes)`
  - `resolveCppInclude(fromPath, specifier, nodes)`
  - `resolveJavaImport(specifier, nodes)`
  - `resolveCsharpUsing(specifier, nodes)`
  - `inferEdgeKind(language, isReexport)` -> `'import' | 'include' | 're-export'`

## 3. Protocolos de Manejo de Errores y Mitigación
- **Referencias externas o inexistentes**: `resolveImportToNodePath` retorna `null` de forma segura; `enqueueNeighbors` omite la arista sin lanzar excepciones ni fabricar enlaces hacia archivos no relacionados, sin realizar lecturas ni escaneos de directorio en disco (`fs.readdirSync`/`fs.existsSync`).
- **Manifiestos ausentes, sobredimensionados o malformados (`go.mod`, `tsconfig.json`)**: antes de leer un manifiesto raíz se valida `assertConfinedPath(repoRoot, manifestRelPath)` y `stat.size <= MAX_FILE_BYTES`; el parseo defensivo ignora `tsconfig.json` `extends` (prohibido el recorrido no confinado), filtra `FORBIDDEN_PROTO_KEYS` sobre un objeto `Object.create(null)` para `tsConfigPaths` y degrada limpiamente a resolución relativa/por sufijo sin interrumpir la indexación.
- **Path Traversal / Symlink Escape (`SEC-REQ-065-CODE-GRAPH-FS-JAIL-001`)**: tras normalizar `\` -> `/`, cualquier ruta o especificador que contenga `\0`, segmentos `..`, `/` inicial o prefijo Windows (`^[A-Za-z]:`) es descartado inmediatamente retornando `null` antes de `path.posix.join` o `Object.hasOwn(nodes, ...)`.
- **Resistencia ReDoS (`CWE-1333`)**: `PolyglotFallbackAdapter`, `GoGraphAdapter` y `RustGraphAdapter` aplican escaneo lineal / máquina de estados y truncado o descarte por línea (`MAX_LINE_CHARS = 4096`) sin expresiones regulares con cuantificadores anidados.

## 4. Conformidad con la Política de Licencias (`license-policy.yaml`)
Todas las utilidades empleadas pertenecen al runtime estándar de Node.js (`node:path`, `node:fs`) y a dependencias ya aprobadas en `license-policy.yaml` (`typescript`). No se añaden dependencias externas nuevas.

## 5. Historial de Revisiones

| Versión | Fecha | Autor | Descripción del Cambio | Referencia |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-11-29 | agent-system-architect | Diseño técnico formal de resolución multi-lenguaje y confinamiento FS-Jail | CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION |
| **1.0.1** | 2026-11-29 | agent-system-architect | Remediación Red-Team Checkpoint 1: FS-Jail pre-join, anti-prototype-pollution, extracción lineal anti-ReDoS, no disk I/O en BFS, canal `reexports` y `version: '1.1'` | CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION |
