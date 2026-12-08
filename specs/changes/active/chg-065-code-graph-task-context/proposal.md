---
id: CHG-065-CODE-GRAPH-TASK-CONTEXT
type: spec-change-proposal
title: "Code Graph Repo-Map and Task Context Packer"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-065-CODE-GRAPH-CONTEXT
    digest: sha256:d3a2c383fb03e63aca7460019ecd1bda9a6322976b492a816307b481916a1c20
    comment: Citación de use-case (Code Graph Repo-Map & Task Context Packer)
  - id: FR-065-CODE-GRAPH-REPO-MAP-001
    digest: sha256:d9e8c848393d9be459dfaae32a6f53a211608af25a828ea611a0cf47d27af93f
    comment: Requerimiento funcional de grafo incremental de código y consulta k-hop acotada
  - id: FR-065-TASK-CONTEXT-PACKER-001
    digest: sha256:d4af77bdd657927493d3de493052cc11194379d5fb8287b3b24375d8dbda1423
    comment: Requerimiento funcional de empaquetador de contexto de tarea bajo demanda
  - id: SEC-REQ-065-BOUNDED-GRAPH-TRAVERSAL-001
    digest: sha256:b404cd5baf9295cad3f071658e05c3095e640174c81098e9f2ae7abeb6848f1e
    comment: Control de seguridad para límites de profundidad, ciclos/symlinks y redacción de rutas
  - id: SEC-REQ-065-CODE-GRAPH-FS-JAIL-001
    digest: sha256:5eb141419e072a085fe0cc411b3a516022ade93acfe440f4f4f67f59d819a51d
    comment: Control de seguridad para confinamiento en repoRoot (FS-Jail) e integridad de caché
  - id: SEC-REQ-065-CODE-GRAPH-SAFE-EXEC-001
    digest: sha256:88928be80800b9060a619b22b1e42000c265ac4164b7f7ac5609290b4e922178
    comment: Control de seguridad para ejecución segura de toolchains nativos y fallback políglota
  - id: PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001
    digest: sha256:bce68c9b382b8437980cefcffa4a0b8d8bb8721b1a0dc564d75d00d80f47fba1
    comment: Control de privacidad y minimización de datos AST/especificaciones y redacción de literales
  - id: CMP-065-CODE-GRAPH-CONTEXT-ENGINE
    digest: sha256:5cf40306721e5451b974cffc5cf8cc9a1a440da2292c8ff9a3b91311d923372c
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
