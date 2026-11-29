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
citations:
  - id: UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
    digest: sha256:5e8cd400de85f554ab7e27d7b10adc38a7c265261cddc65a143eb348a6280476
    comment: Citación de use-case (Multi-Language Code Graph Symbol & Edge Resolution)
  - id: FR-066-MULTILANG-GRAPH-RESOLUTION-001
    digest: sha256:625f779c860559642cb441ef972becec2571aa7203710428a53b002436b15ce0
    comment: Requerimiento derivado de UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
  - id: CMP-065-CODE-GRAPH-CONTEXT-ENGINE
    digest: sha256:5cf40306721e5451b974cffc5cf8cc9a1a440da2292c8ff9a3b91311d923372c
    comment: Componente de arquitectura hexagonal extendido para resolución multi-lenguaje
---

# Diseño Técnico: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION

## 1. Mapeo Arquitectónico y Enclave Zero Trust
`CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION` opera dentro de `CMP-065-CODE-GRAPH-CONTEXT-ENGINE` (subconjunto modular de `CMP-CORE` en el enclave `SEC-ENC-DMZ`) respetando estrictamente la Arquitectura Hexagonal:
- **Núcleo de Aplicación (`packages/core/src/code-graph/`)**:
  - `import-resolver.ts`: nuevo módulo de dominio puro que encapsula `resolveImportTarget` y resolvers especializados por familia de lenguaje (TS/JS, Python, Go, Rust, C/C++, Java, C#), manteniendo cada función `<= 40` líneas y complejidad ciclomática `CC <= 10`.
  - `code-graph-service.ts`: delega en `import-resolver.ts` durante el recorrido BFS acotado (`SEC-REQ-065-BOUNDED-GRAPH-TRAVERSAL-001`) y clasifica cada arista emitida con su `kind` exacto (`'import' | 'include' | 're-export'`).
- **Adaptadores de Salida (`packages/core/src/code-graph/adapters/`)**:
  - `python-graph-adapter.ts`: conserva los puntos iniciales de `ast.ImportFrom.level` y soporta `node.module is None` (p. ej. `from . import foo` -> `.foo`).
  - `rust-graph-adapter.ts` y `go-graph-adapter.ts`: extraen módulos e importaciones intra-repositorio (`mod`/`pub mod`, `use` agrupados `crate::a::{b, c}`, bloques `import (...)` en Go).
  - `polyglot-fallback-adapter.ts`: corrige detección de `type Name struct/interface` en Go con visibilidad PascalCase, modificadores múltiples (`sealed`/`abstract`/`static`/`partial`/`final`), `pub(crate)`/`pub(super)` en Rust, clases en la misma línea tras `namespace` y visibilidad `exported` precisa.
  - `typescript-graph-adapter.ts` y `cpp-graph-adapter.ts`: preservan metadatos o convenciones de prefijo/especificador para distinguir `re-export` (`export ... from`) e `include` (`#include`) al construir aristas.
- **Confinamiento FS-Jail (`SEC-REQ-065-CODE-GRAPH-FS-JAIL-001`)**:
  - Toda ruta candidata generada por `import-resolver.ts` (incluyendo rutas relativas `../`, alias de `tsconfig.json`, rutas de paquete Go o cabeceras C/C++) es normalizada en POSIX relativo a `repoRoot`, validada contra escapes (`..` fuera de raíz, bytes nulos `\0`, rutas absolutas externas) y verificada mediante `Object.hasOwn(nodes, candidate)` para prevenir Prototype Pollution (`CWE-1321`).

## 2. Contratos de Datos e Interfaces
- `CodeGraphEdge.kind` (`packages/core/src/code-graph/types.ts`): `'import' | 're-export' | 'include'`.
- `resolveImportToNodePath(fromPath, specifier, nodes, context?)`: firma compatible hacia atrás en `code-graph-service.ts` / `import-resolver.ts` que acepta contexto opcional de repositorio (p. ej. mapa de `go.mod` / `tsconfig.json` `paths` previamente cargados bajo FS-Jail) para resolver especificadores en O(1)/O(k) sin re-leer disco en cada arista del BFS.
- Descomposición modular en `import-resolver.ts` (`<= 40` líneas/función, `CC <= 10`):
  - `resolveTsJsImport(fromPath, specifier, nodes, tsConfigPaths?)`
  - `resolvePythonImport(fromPath, specifier, nodes)`
  - `resolveGoImport(specifier, nodes, goModulePrefix?)`
  - `resolveRustImport(fromPath, specifier, nodes)`
  - `resolveCppInclude(fromPath, specifier, nodes)`
  - `resolveJavaImport(specifier, nodes)`
  - `resolveCsharpUsing(specifier, nodes)`
  - `inferEdgeKind(language, rawSpecifier)` -> `'import' | 'include' | 're-export'`

## 3. Protocolos de Manejo de Errores y Mitigación
- **Referencias externas o inexistentes**: `resolveImportToNodePath` retorna `null` de forma segura; `enqueueNeighbors` omite la arista sin lanzar excepciones ni fabricar enlaces hacia archivos no relacionados.
- **Manifiestos ausentes o malformados (`go.mod`, `tsconfig.json`)**: el parseo defensivo captura errores de formato/JSON y degrada limpiamente a resolución relativa/por sufijo sin interrumpir la indexación.
- **Path Traversal / Symlink Escape (`SEC-REQ-065-CODE-GRAPH-FS-JAIL-001`)**: cualquier ruta normalizada que comience por `..` o contenga `\0` es descartada inmediatamente retornando `null`.

## 4. Conformidad con la Política de Licencias (`license-policy.yaml`)
Todas las utilidades empleadas pertenecen al runtime estándar de Node.js (`node:path`, `node:fs`) y a dependencias ya aprobadas en `license-policy.yaml` (`typescript`). No se añaden dependencias externas nuevas.

## 5. Historial de Revisiones

| Versión | Fecha | Autor | Descripción del Cambio | Referencia |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-11-29 | agent-system-architect | Diseño técnico formal de resolución multi-lenguaje y confinamiento FS-Jail | CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION |
