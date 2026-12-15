---
id: FR-065-CODE-GRAPH-REPO-MAP-001
type: functional-requirement
title: Incremental Code Graph (Repo-Map) & Bounded k-Hop Querying
status: draft
derived-from:
  - UC-065-CODE-GRAPH-CONTEXT
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-065-NOMINAL-GRAPH-AND-CONTEXT-PACK
  - scenario-ref: SB-065-FAIL-1-MISSING-TASK-OR-UNINDEXED
uses-terms:
  - TERM-065-CODE-GRAPH-CONTEXT
---

## Requirement
1. **Incremental Local Cache**: The Code Graph MUST be cached locally at `.aisdlc/cache/code-graph.json` (gitignored) and invalidated per file using content hash and `mtime`, reusing unchanged files without re-parsing.
2. **Native Toolchain Priority with Polyglot Fallback**: Symbol and import extraction MUST prioritize native language toolchains (TypeScript compiler/AST, Python `ast`, `go list -json`, `cargo metadata`, `compile_commands.json` / `clang -MM`) and fall back to `polyglot-scanner` for Java, C#, or when a native CLI is unavailable.
3. **Bounded k-Hop Query (`query_code_graph(target, depth?)`)**: Querying a target file or symbol MUST return bounded k-hop symbol signatures and import/dependency edges up to `depth` hops within `repoRoot`, and MUST NEVER include full source file bodies.

## Rationale
Enables fast, deterministic repository structure discovery without reading entire source files into the agent context window.
