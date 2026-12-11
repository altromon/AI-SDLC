---
id: LC-065-CODE-GRAPH-CONTEXT-LIFECYCLE
type: domain-lifecycle
title: Incremental Code Graph Indexing and Task Context Packing Lifecycle
status: draft
subject: TERM-065-CODE-GRAPH-CONTEXT
states:
  - id: CACHE-VALIDATING
    title: Validating Incremental Code Graph Cache
    initial: true
  - id: GRAPH-INDEXING
    title: Indexing Modified Files via Native AST or Fallback
  - id: CONTEXT-PACKING
    title: Packing Cited Specs and Bounded k-Hop Subgraph
  - id: CONTEXT-PACKED
    title: Minimal Task Context Packed Deterministically
    terminal: true
  - id: CONTEXT-RESOLUTION-FAILED
    title: Context Resolution Failed for Unknown Task or Invalid Target
    terminal: true
transitions:
  - id: TR-065-INDEX-DELTA
    title: Re-Index Only New or Modified Files
    from:
      - CACHE-VALIDATING
    to: GRAPH-INDEXING
    trigger: Cache is missing or files have changed mtime or content hash
  - id: TR-065-PACK-FROM-GRAPH
    title: Pack Cited Specs and k-Hop Code Subgraph
    from:
      - GRAPH-INDEXING
    to: CONTEXT-PACKING
    trigger: query_code_graph or get_task_context resolves target files and task citations
  - id: TR-065-EMIT-PACKED-CONTEXT
    title: Emit Deterministic Token-Minimized Payload
    from:
      - CONTEXT-PACKING
    to: CONTEXT-PACKED
    trigger: Cited summaries and bounded k-hop signatures/edges are assembled without full bodies
  - id: TR-065-FAIL-UNKNOWN-TARGET
    title: Fail Explicitly on Unknown Task or Missing Target
    from:
      - CONTEXT-PACKING
    to: CONTEXT-RESOLUTION-FAILED
    trigger: Requested TSK-* identifier or target path is missing or outside repoRoot
---

## Purpose

Defines the deterministic state machine for incremental Code Graph construction and on-demand task context packing (`UC-065-CODE-GRAPH-CONTEXT`).

## Invariants

Unchanged files hit cache without re-parsing, full source file bodies are never included in payloads, and traversal remains bounded by `depth` within `repoRoot`.

## State Semantics

- `CACHE-VALIDATING`: initial state validating `.aisdlc/cache/code-graph.json` per-file `mtime` and hashes.
- `GRAPH-INDEXING`: intermediate state prioritizing native toolchains with automatic `polyglot-scanner` fallback.
- `CONTEXT-PACKING`: intermediate state merging cited spec summaries (`FR-*`, `CMP-*`, `ADR-*`, `SEC-REQ-*`, `PRIV-REQ-*`) with the k-hop code subgraph.
- [CONTEXT-PACKED -> NOMINAL]
- [CONTEXT-RESOLUTION-FAILED -> FAIL]

## Transition Semantics

- `TR-065-INDEX-DELTA`: `CACHE-VALIDATING -> GRAPH-INDEXING` when cache misses or files changed.
- `TR-065-PACK-FROM-GRAPH`: `CACHE-VALIDATING | GRAPH-INDEXING -> CONTEXT-PACKING` when resolving `TSK-*` and target files.
- `TR-065-EMIT-PACKED-CONTEXT`: `CONTEXT-PACKING -> CONTEXT-PACKED` returning deterministic bounded output.
- `TR-065-FAIL-UNKNOWN-TARGET`: `CACHE-VALIDATING | CONTEXT-PACKING -> CONTEXT-RESOLUTION-FAILED` reporting missing `TSK-*` or invalid target.

## Boundaries

Applies to `CMP-065-CODE-GRAPH-CONTEXT-ENGINE`, `CMP-MCP-SERVER`, and `CMP-CLI`.
