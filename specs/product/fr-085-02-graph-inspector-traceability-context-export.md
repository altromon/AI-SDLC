---
id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
type: functional-requirement
title: Complete PDaC v0.3 Graph, Inspector, Traceability, Task Context Packer, and Bilingual Active Requirements Export
status: active
derived-from:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
verification:
  - scenario-ref: SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC
  - scenario-ref: SB-085-FAIL-2-GRAPH-TRACEABILITY-AND-EXPORT-GAPS
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---


## Requirement

1. **Dashboard Artifact Graph (`packages/core/src/reporters/dashboard-graph.ts`)**:
   - `NON_GRAPH_TYPES` MUST NOT exclude `term` (and `classifyArtifactLayerAndType` MUST NOT filter out `TERM-*`, `LC-*`, `SB-*`, or `CON-*`).
   - `dashboard-graph.ts` MUST emit typed Cytoscape nodes and directed semantic edges for `TERM-*` (`domain-term`), `LC-*` (`domain-lifecycle`), `SB-*` (`structured-behaviour`), and `CON-*` (`constraint`) covering `uses-terms`, `subject`, `illustrates`, `covers-transition`, `derived-from`, and `verification[].scenario-ref`.
2. **Inspector, Traceability & Task Context Packer (`packages/core/src/inspector/index.ts`, `packages/core/src/verifiers/traceability.ts`, `packages/core/src/code-graph/task-context-packer.ts`)**:
   - `aisdlc inspect`, `aisdlc verify traceability`, and `aisdlc context pack` (`get_task_context`) MUST resolve, traverse, and hydrate `TERM-*`, `LC-*`, `SB-*`, and `CON-*` artifacts and their upstream/downstream relationships cleanly with zero broken links.
3. **Bilingual Active Requirements Export (`scripts/export-active-requirements.ts`)**:
   - `scripts/export-active-requirements.ts` MUST support homogeneous `en` and `es` section headings (such as `## Requirement` / `## Requisito` and `## 1. ...`) and include PDaC v0.3 (`v1alpha2`) active artifacts (`FR-*`, `QR-*`, `CON-*`, `SEC-REQ-*`, `PRIV-REQ-*`, `LC-*`, `SB-*`, `TERM-*`).

## Rationale

Without full `TERM-*`, `LC-*`, `SB-*`, and `CON-*` support across the graph builder, inspector, traceability verifier, task context packer, and requirements exporter, PDaC v0.3 artifacts remain invisible to dashboards, audits, and agent context hydration.
