---
id: TERM-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: domain-term
title: Code Graph Search Effectiveness, Bidirectional Traversal, and Compact Root-Aware Querying
status: draft
defined-in: BC-AGENT-INTERFACE
---


## Definition

A cohesive set of five code-graph indexing, resolution, traversal, serialization, and MCP root-discovery capabilities in `BC-AGENT-INTERFACE`: (1) bidirectional k-hop traversal (`direction: 'both' | 'out' | 'in'`, default `'both'`) with a reverse/incoming edge index, self-loop prevention (`targetPath === fromPath`), and C# namespace symbol cross-matching; (2) `.NET` build directory exclusion (`bin`, `obj`, `TestResults`, `StrykerOutput`, `.backup`) plus linear-time Razor/Blazor (`.razor`, `.cshtml`) indexing; (3) real truncated `SymbolSignature` extraction with 1-indexed `line` numbers and tiered target matching (exact -> basename -> case-insensitive exact -> bounded case-insensitive substring) in `resolveStartNodes()`; (4) compact k-hop serialization (`compact: true` default in `query_code_graph`) preserving full start nodes (`hop === 0`) while stripping bulky metadata and non-exported symbols from neighbors (`hop > 0`); and (5) deterministic MCP default root resolution (`params.root` -> CLI `--root` -> `AISDLC_WORKSPACE_ROOT` -> MCP `roots/list` -> `process.cwd()`) within FS-jail confinement alongside root-diagnostic `ERR_TARGET_NOT_FOUND` errors.

## Distinguish From

Differs from the baseline forward-only code graph (`TERM-065-CODE-GRAPH-CONTEXT`), which traverses only outgoing edges, returns verbose full neighbor metadata on every hop, collapses C# namespace imports to the first alphabetical file, skips `.razor`/`.cshtml` files, and falls back directly to `process.cwd()` without MCP `roots/list` or root diagnostics.

## Usage

Implemented by `packages/core/src/code-graph/code-graph-service.ts`, `packages/core/src/code-graph/polyglot-fallback-adapter.ts`, `packages/core/src/code-graph/types.ts`, and `packages/mcp/src/` (`query_code_graph` tool and MCP root resolver).
