---
id: LC-097-CODE-GRAPH-QUERY-LIFECYCLE
type: domain-lifecycle
title: Root-Aware Bidirectional Code Graph Query Lifecycle
status: draft
subject: TERM-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
states:
  - id: CGQ-PENDING
    title: Code Graph Query Requested
    initial: true
  - id: CGQ-RESOLVING
    title: Resolving Workspace Root, Indexing Polyglot/Razor Files, Matching Targets, and Traversing Edges
  - id: CGQ-COMPLETED
    title: Bidirectional Subgraph Resolved and Serialized
    terminal: true
  - id: CGQ-TARGET-NOT-FOUND
    title: Target Unmatched with Effective Root Diagnostic
    terminal: true
transitions:
  - id: TR-097-START
    title: Begin Root-Aware Code Graph Query
    from:
      - CGQ-PENDING
    to: CGQ-RESOLVING
    trigger: query_code_graph or CodeGraphService.query is invoked with a target and optional direction, depth, compact, or root parameters
  - id: TR-097-COMPLETE
    title: Return Bidirectional Compact or Verbose Subgraph
    from:
      - CGQ-RESOLVING
    to: CGQ-COMPLETED
    trigger: Effective root is confined and indexed, resolveStartNodes matches at least one node via exact or tiered fallback, and traverseKHop serializes the requested directional subgraph
  - id: TR-097-NOT-FOUND
    title: Emit Root-Diagnostic ERR_TARGET_NOT_FOUND
    from:
      - CGQ-RESOLVING
    to: CGQ-TARGET-NOT-FOUND
    trigger: resolveStartNodes finds zero matching nodes after exact and tiered fallback attempts
---

## Purpose

Defines the deterministic state machine governing `TERM-097-CODE-GRAPH-SEARCH-EFFECTIVENESS` from MCP root resolution and polyglot/Razor indexing through tiered target matching, bidirectional k-hop traversal, and compact/verbose subgraph serialization.

## Invariants

Every non-terminal state (`CGQ-PENDING`, `CGQ-RESOLVING`) has a directed path to a terminal state. Workspace root resolution MUST respect FS-jail confinement (`resolveRoot`). Graph indexing MUST exclude `.NET` build artifact directories (`bin`, `obj`, `TestResults`, `StrykerOutput`, `.backup`), MUST prevent self-loops (`targetPath === fromPath`), and MUST emit actionable root diagnostics whenever a target cannot be resolved (`CGQ-TARGET-NOT-FOUND`).

## State Semantics

- `CGQ-PENDING`: initial state prior to root resolution and graph querying.
- `CGQ-RESOLVING`: active state where the MCP server resolves the effective root, indexes polyglot and `.razor`/`.cshtml` source files with real signatures and 1-indexed line numbers, resolves C# namespace symbol edges, executes tiered start-node matching, and runs bidirectional `traverseKHop` with optional compact projection.
- [CGQ-COMPLETED -> NOMINAL]
- [CGQ-TARGET-NOT-FOUND -> FAIL]

## Transition Semantics

- `TR-097-START`: `CGQ-PENDING -> CGQ-RESOLVING` when a code-graph query starts.
- `TR-097-COMPLETE`: `CGQ-RESOLVING -> CGQ-COMPLETED` when one or more start nodes are matched and the directional subgraph is returned in compact or verbose form.
- `TR-097-NOT-FOUND`: `CGQ-RESOLVING -> CGQ-TARGET-NOT-FOUND` when no target matches after tiered fallback, returning `ERR_TARGET_NOT_FOUND` with the effective resolved `root` and zero-files / missing-`.aisdlc` diagnostic hints.

## Boundaries

Applies to `packages/core/src/code-graph/` (`code-graph-service.ts`, `polyglot-fallback-adapter.ts`, `types.ts`) and `packages/mcp/src/` within `BC-AGENT-INTERFACE`.
