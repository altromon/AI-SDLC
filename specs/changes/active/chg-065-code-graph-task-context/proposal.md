---
id: CHG-065-CODE-GRAPH-TASK-CONTEXT
type: spec-change-proposal
title: "Code Graph Repo-Map and Task Context Packer"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-065-CODE-GRAPH-CONTEXT
    digest: sha256:4064305cd2260e02a8b07f94b3a755e4f294fb8eb60c65c90986357fa04dd1f4
    comment: Citación de use-case (Code Graph Repo-Map & Task Context Packer)
  - id: FR-065-CODE-GRAPH-REPO-MAP-001
    digest: sha256:e1c895ecabca764af423dab6cecd75dc267f7f0e2c8f95f892ce97828ba46380
    comment: Requerimiento funcional de grafo incremental de código y consulta k-hop acotada
  - id: FR-065-TASK-CONTEXT-PACKER-001
    digest: sha256:4fff300d132b16a7db68ed3b303fe7b373dea7432c7c69958eaba73b99bba594
    comment: Requerimiento funcional de empaquetador de contexto de tarea bajo demanda
  - id: SEC-REQ-065-BOUNDED-GRAPH-TRAVERSAL-001
    digest: sha256:6f157b7674c7d4f0055447a3bd7157ca95a2fdd693ecf65baccbe356f5266b50
    comment: Control de seguridad para límites de profundidad, ciclos/symlinks y redacción de rutas
  - id: SEC-REQ-065-CODE-GRAPH-FS-JAIL-001
    digest: sha256:a28d5d53444b73be69f35608fecedca9e022f523570821bfd1736bf9598c7fa8
    comment: Control de seguridad para confinamiento en repoRoot (FS-Jail) e integridad de caché
  - id: SEC-REQ-065-CODE-GRAPH-SAFE-EXEC-001
    digest: sha256:211380d1b81a4a34a58fcde1523cfbe2751593d13c98af25901e67ab48ff2e22
    comment: Control de seguridad para ejecución segura de toolchains nativos y fallback políglota
  - id: PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001
    digest: sha256:e3cd26db2a0a8edcd2870d47c4e573bf84ed9ddb73c187e4858f324d8fec7b99
    comment: Control de privacidad y minimización de datos AST/especificaciones y redacción de literales
  - id: CMP-065-CODE-GRAPH-CONTEXT-ENGINE
    digest: sha256:a6015aff35c90e2330621fc111871b0d070e350573d01f7418ef0c62cbc24984
    comment: Componente arquitectónico hexagonal del motor de Code Graph y Task Context Packer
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
