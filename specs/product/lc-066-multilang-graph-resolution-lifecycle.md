---
id: LC-066-MULTILANG-GRAPH-RESOLUTION-LIFECYCLE
type: domain-lifecycle
title: Multi-Language Code Graph Extraction and Edge Resolution Lifecycle
status: draft
subject: TERM-066-MULTILANG-GRAPH-RESOLUTION
states:
  - id: SOURCE-PARSING
    title: Extracting Symbols and Import Directives per Language
    initial: true
  - id: EDGE-RESOLVING
    title: Resolving Language Directives to Repository Node Paths
  - id: MULTILANG-GRAPH-RESOLVED
    title: Multi-Language Graph Edges and Visibility Resolved
    terminal: true
  - id: UNRESOLVED-REF-IGNORED
    title: External or Unresolvable Reference Safely Omitted
    terminal: true
transitions:
  - id: TR-066-EXTRACT-SYMBOLS
    title: Extract Symbols, Visibility, and Directives
    from:
      - SOURCE-PARSING
    to: EDGE-RESOLVING
    trigger: Native AST adapter or PolyglotFallbackAdapter parses source files
  - id: TR-066-RESOLVE-EDGES
    title: Resolve Inter-File Edges to Repository Node Paths
    from:
      - EDGE-RESOLVING
    to: MULTILANG-GRAPH-RESOLVED
    trigger: resolveImportToNodePath maps directives to existing repo files with accurate edge kind
  - id: TR-066-OMIT-EXTERNAL-REF
    title: Omit Unresolvable or External Reference Without Fabricating Edges
    from:
      - EDGE-RESOLVING
    to: UNRESOLVED-REF-IGNORED
    trigger: Reference points outside repository or has no matching file node
---

## Purpose

Defines the deterministic state machine for multi-language symbol extraction and inter-file edge resolution (`UC-066-MULTILANG-CODE-GRAPH-RESOLUTION`).

## Invariants

Every resolved edge maps to an existing repository file node with accurate `kind` (`import`, `include`, `re-export`), and external/unresolvable references never fabricate edges to unrelated files.

## State Semantics

- `SOURCE-PARSING`: initial state running `PythonGraphAdapter`, `GoGraphAdapter`, `RustGraphAdapter`, TypeScript AST, or `PolyglotFallbackAdapter`.
- `EDGE-RESOLVING`: intermediate state running `resolveImportToNodePath` with language-specific rules.
- [MULTILANG-GRAPH-RESOLVED -> NOMINAL]
- [UNRESOLVED-REF-IGNORED -> FAIL]

## Transition Semantics

- `TR-066-EXTRACT-SYMBOLS`: `SOURCE-PARSING -> EDGE-RESOLVING` extracting symbols, export visibility, and raw import/include/re-export directives.
- `TR-066-RESOLVE-EDGES`: `EDGE-RESOLVING -> MULTILANG-GRAPH-RESOLVED` emitting resolved inter-file edges.
- `TR-066-OMIT-EXTERNAL-REF`: `EDGE-RESOLVING -> UNRESOLVED-REF-IGNORED` returning `null` without fabricating false edges.

## Boundaries

Applies to `CMP-065-CODE-GRAPH-CONTEXT-ENGINE` across TS/JS, Python, Go, Rust, C/C++, Java, and C#.
