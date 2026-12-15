---
id: CHG-065-CODE-GRAPH-TASK-CONTEXT
type: spec-change-proposal
title: "Code Graph Repo-Map and Task Context Packer"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-065-CODE-GRAPH-CONTEXT
    digest: sha256:89b88ee7509f37dd03b3fadc1edc6f390f5a0ad264675605bbed07f445906e69
    comment: Citación de use-case (Code Graph Repo-Map & Task Context Packer)
  - id: FR-065-CODE-GRAPH-REPO-MAP-001
    digest: sha256:4706436028ac0f9de025d48162215345c49767ee9efc4eeda29ff0c4df7ac250
    comment: Requerimiento funcional de grafo incremental de código y consulta k-hop acotada
  - id: FR-065-TASK-CONTEXT-PACKER-001
    digest: sha256:bf110e2d183207e621f67916a463fcf0e2f191053a3c7707518c9ad49cf4d3d5
    comment: Requerimiento funcional de empaquetador de contexto de tarea bajo demanda
  - id: SEC-REQ-065-BOUNDED-GRAPH-TRAVERSAL-001
    digest: sha256:991a2065f9a6e85bd6d41bbc16f4d23f14f4b31616a93aee7356c54794d2d898
    comment: Control de seguridad para límites de profundidad, ciclos/symlinks y redacción de rutas
  - id: SEC-REQ-065-CODE-GRAPH-FS-JAIL-001
    digest: sha256:0cb8a7fc612bab3a204a174f62665950041660d48f8f0acc429ac12f18ac90db
    comment: Control de seguridad para confinamiento en repoRoot (FS-Jail) e integridad de caché
  - id: SEC-REQ-065-CODE-GRAPH-SAFE-EXEC-001
    digest: sha256:c8618717fd49ae3749d153683e3af420be02e5b0ee9d920921b22577a7719d7f
    comment: Control de seguridad para ejecución segura de toolchains nativos y fallback políglota
  - id: PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001
    digest: sha256:839c86ab3ad8dc1f2767862e4cd28c959a475ecfa3dd5520ef6ac92b5ec53b23
    comment: Control de privacidad y minimización de datos AST/especificaciones y redacción de literales
  - id: CMP-065-CODE-GRAPH-CONTEXT-ENGINE
    digest: sha256:a6015aff35c90e2330621fc111871b0d070e350573d01f7418ef0c62cbc24984
    comment: Componente arquitectónico hexagonal del motor de Code Graph y Task Context Packer
pdac-scope: cited
---

# Propuesta de Cambio: CHG-065-CODE-GRAPH-TASK-CONTEXT

## 1. Motivación y Alcance
Implementar `UC-065-CODE-GRAPH-CONTEXT` (`1 UC-* = 1 CHG-*`) mediante el componente hexagonal `CMP-065-CODE-GRAPH-CONTEXT-ENGINE` en `@ai-sdlc/core`, expuesto por los puertos de entrada `@ai-sdlc/mcp` (`CMP-MCP-SERVER`: herramientas `query_code_graph` y `get_task_context`) y `@ai-sdlc/cli` (`CMP-CLI`: comandos `aisdlc graph query` y `aisdlc context pack`).

El cambio habilita:
- Indexación incremental de Code Graph (Repo-Map) en `.aisdlc/cache/code-graph.json` (excluido de Git) con invalidación por `mtime` y hash SHA-256.
- Prioridad de toolchains nativos (`TypeScript` compiler/AST, `Python ast`, `go list -json`, `cargo metadata`, `compile_commands.json` / `clang -MM`) con fallback automático a `polyglot-scanner` para Java, C# o entornos sin CLI nativo.
- Empaquetado bajo demanda (`get_task_context(taskId, depth?)`) que combina el subgrafo mínimo de especificaciones citadas (`FR-*`, `CMP-*`, `ADR-*`, `SEC-REQ-*`, `PRIV-REQ-*`) con el subgrafo de código k-hop en una única respuesta determinista sin cuerpos de archivo.
- Defensa en profundidad: FS-Jail estricto en `repoRoot`, defensa contra Prototype Pollution (`CWE-1321`), ejecución sin shell (`shell: false`), límites estrictos de profundidad/nodos/tamaño, terminación de ciclos/symlinks, y minimización/redacción de PII y secretos.

## 2. Dependencias Externas Evaluadas
- **Cero dependencias npm nuevas**: reutiliza módulos nativos de Node.js (`node:fs`, `node:path`, `node:crypto`, `node:child_process`) y utilidades existentes en `@ai-sdlc/core` (`typescript`, `polyglot-scanner.ts`, `tool-installer.ts`). Cumple `license-policy.yaml` sin introducción de licencias copyleft o comerciales.
