---
id: UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: use-case
title: Code Graph Search Effectiveness, Bidirectional Traversal, Razor Support, Compact Output, and Root Resolution
status: draft
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
---


# UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS: Code Graph Search Effectiveness, Bidirectional Traversal, Razor Support, Compact Output, and Root Resolution

## Summary
As an ACT-AI-AGENT
I want `query_code_graph` and `CodeGraphService` to resolve workspace roots reliably, exclude `.NET` build artifacts while indexing `.razor`/`.cshtml` files, match targets flexibly with real symbol signatures and line numbers, traverse dependencies bidirectionally with accurate C# namespace symbol resolution, and return compact subgraphs by default
To locate callers, callees, and cross-language dependencies in a single low-token MCP call without silent cwd mismatches or missing reverse edges.

## Preconditions
- `[PRE-1]` The workspace contains analyzable polyglot source files (including C# `.cs` and Razor/Blazor `.razor`/`.cshtml` files alongside `.NET` build directories such as `bin/`, `obj/`, `TestResults/`, `StrykerOutput/`, or `.backup/`) accessible within the MCP server's FS-jail confinement (`allowedRoots` / `allowExternalRoots`).
- `[PRE-2]` `ACT-AI-AGENT` invokes `query_code_graph` (via `@aisdlc/mcp`) or `CodeGraphService.query` / `queryMultiple` with a target path, basename, or symbol name and optional traversal `direction`, `depth`, `compact`, and `root` parameters.

## Main Flow
1. `ACT-AI-AGENT` invokes `query_code_graph`, transitioning `LC-097-CODE-GRAPH-QUERY-LIFECYCLE` from `CGQ-PENDING` to `CGQ-RESOLVING`.
2. `@aisdlc/mcp` resolves the effective workspace root using deterministic priority — explicit `params.root` -> explicit CLI `--root` -> `process.env.AISDLC_WORKSPACE_ROOT` -> MCP protocol `roots/list` (when client exposes roots capability and server is connected) -> `process.cwd()` — while strictly enforcing FS-jail confinement (`resolveRoot`).
3. `CodeGraphService` indexes repository files while excluding `.NET` build and artifact directories (`bin`, `obj`, `TestResults`, `StrykerOutput`, `.backup`) and indexing `.razor`/`.cshtml` files (`language: 'razor'`) by extracting `@page`, `@inherits`, `@using`, `@inject`, `@code { ... }` symbols/methods, and component/service references with linear-time anti-ReDoS parsing and `[UNTRUSTED_SRC]` sanitization.
4. `PolyglotFallbackAdapter` extracts 1-indexed `line` numbers and real truncated symbol signatures (preserving modifiers, return type, and parameters within `MAX_SIGNATURE_CHARS` and `[UNTRUSTED_SRC]` sanitization) rather than synthetic `function <name>()` placeholders.
5. For C# `using` and same-namespace references, dependency resolution cross-matches referenced type/symbol identifiers against exported symbols across all matching namespace files rather than collapsing to the alphabetically first `.cs` file, and prevents false self-loops (`targetPath === fromPath`).
6. `resolveStartNodes()` locates starting nodes using exact path/symbol matching with tiered fallback: (a) exact file basename match, (b) case-insensitive exact symbol/path match, and (c) bounded case-insensitive substring match on symbol name or path.
7. `traverseKHop` traverses edges using `direction?: 'both' | 'out' | 'in'` (default `'both'`) via forward and reverse/incoming edge indexes so callers/consumers and outgoing imports are returned without self-loops.
8. When `compact` is enabled (default `true` in `query_code_graph` MCP tool), `CodeGraphService` returns full symbols/fields for start nodes (`hop === 0`) and trims neighbor nodes (`hop > 0`) by omitting `sha256`, `mtimeMs`, and non-exported/private symbols (retaining `path`, `language`, `extractor`, `imports`, and exported symbols); `compact: false` returns full verbose nodes. The lifecycle transitions to `CGQ-COMPLETED`.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` When `resolveStartNodes()` finds no matching file path, basename, or symbol (for example, due to a workspace cwd mismatch or a non-existent target), the query transitions to `CGQ-TARGET-NOT-FOUND` and returns `ERR_TARGET_NOT_FOUND` enriched with the effective resolved `root` and diagnostic hints when 0 source files or no `.aisdlc` directory exist in that root.

## Non-Functional Constraints
- **Linear-Time Anti-ReDoS Parsing & Prompt-Injection Hygiene**: Razor/Blazor and polyglot signature extraction MUST execute in linear time without catastrophic backtracking and MUST sanitize extracted content with `[UNTRUSTED_SRC]` bounds and `MAX_SIGNATURE_CHARS`.
- **FS-Jail Confinement Integrity**: Workspace root resolution via `AISDLC_WORKSPACE_ROOT` or MCP `roots/list` MUST NEVER bypass `allowExternalRoots` / `allowedRoots` / `resolveRoot` security boundaries.
- **Bounded Fallback & Token Efficiency**: Substring target fallback MUST be capped to prevent result explosion, and `compact: true` MUST measurably reduce serialized payload size for multi-hop subgraphs while remaining backward-compatible via `compact: false`.
