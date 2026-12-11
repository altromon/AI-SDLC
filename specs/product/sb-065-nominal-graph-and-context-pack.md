---
id: SB-065-NOMINAL-GRAPH-AND-CONTEXT-PACK
type: structured-behaviour
title: Build incremental code graph and pack minimal task context in one call
status: draft
illustrates:
  - UC-065-CODE-GRAPH-CONTEXT
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-065-CODE-GRAPH-CONTEXT-LIFECYCLE
  transition: TR-065-EMIT-PACKED-CONTEXT
given:
  - an initialized AI-SDLC repository with source files and a valid TSK-* citing FR-*, CMP-*, ADR-*, SEC-REQ-*, or PRIV-REQ-*
when: query_code_graph or get_task_context is invoked with a bounded depth
then:
  - unchanged files reuse .aisdlc/cache/code-graph.json and modified files use native toolchains with polyglot-scanner fallback
  - the single response returns concise cited spec summaries and k-hop symbol signatures and edges without full file bodies
uses-terms:
  - TERM-065-CODE-GRAPH-CONTEXT
---

## Intent

[COVERS: NOMINAL]
Verifies incremental caching, native-first polyglot extraction, and token-minimized deterministic packing for `query_code_graph` and `get_task_context`.

## Boundaries

Covers `TR-065-EMIT-PACKED-CONTEXT` (`CONTEXT-PACKING -> CONTEXT-PACKED`), `FR-065-CODE-GRAPH-REPO-MAP-001`, and `FR-065-TASK-CONTEXT-PACKER-001`.
