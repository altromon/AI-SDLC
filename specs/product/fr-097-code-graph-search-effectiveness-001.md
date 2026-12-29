---
id: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
type: functional-requirement
title: Bidirectional Traversal, C# Namespace Resolution, .NET Artifact Exclusion & Razor Support, Real Signatures & Tiered Matching, Compact Output, and MCP Root Diagnostics
status: draft
derived-from:
  - UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS
  - scenario-ref: SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS
uses-terms:
  - TERM-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
---


## Requirement

1. **Bidirectional Traversal & Accurate C# Dependency Resolution (Issue #286)**:
   - `traverseKHop` MUST support `direction?: 'both' | 'out' | 'in'` (default `'both'`) backed by a reverse/incoming edge index so callers and consumers (`in`) are returned alongside outgoing imports (`out`).
   - Edge construction and traversal MUST prevent false self-loops (`targetPath === fromPath`).
   - C# `using` and same-namespace resolution MUST cross-match referenced type/symbol identifiers in the importing file against exported symbols of candidate `.cs` files in the matching namespace, linking to all actually referenced files instead of collapsing to the single alphabetically first `.cs` file in a suffix-matching directory.

2. **Exclude `.NET` Build Artifacts & Support `.razor`/`.cshtml` Indexing (Issue #287)**:
   - `EXCLUDED_DIRS` in `packages/core/src/code-graph/code-graph-service.ts` MUST include `'bin'`, `'obj'`, `'TestResults'`, `'StrykerOutput'`, and `'.backup'`.
   - `detectLanguage` MUST recognize `.razor` and `.cshtml` files as `'razor'`.
   - `PolyglotFallbackAdapter` (or a dedicated Razor extractor) MUST index `.razor`/`.cshtml` files by extracting `@page`, `@inherits`, `@using`, `@inject`, `@code { ... }` symbols/methods, and component/service references using linear-time anti-ReDoS parsing with `[UNTRUSTED_SRC]` sanitization.

3. **Real Signatures, 1-Indexed Line Numbers & Tiered Target Matching (Issue #288)**:
   - `SymbolSignature` MUST support an optional 1-indexed `line?: number`.
   - `PolyglotFallbackAdapter` MUST extract real truncated signatures (preserving modifiers, return type, and parameters within `MAX_SIGNATURE_CHARS` and `[UNTRUSTED_SRC]` sanitization) instead of synthetic `function <name>()` strings.
   - `resolveStartNodes()` MUST implement tiered fallback when exact path/symbol matching fails: (a) exact file basename match (e.g., `BillingLifecycleService.cs`), (b) case-insensitive exact symbol or path match, and (c) bounded case-insensitive substring match on symbol name or path (capped to avoid result explosion).

4. **Compact Output Mode for `query_code_graph` (Issue #289)**:
   - `CodeGraphService.query` / `queryMultiple` options and the `query_code_graph` MCP tool MUST support `compact?: boolean` (default `true` in `query_code_graph`).
   - Under `compact: true`, start/target nodes (`hop === 0`) MUST include full symbols and relevant fields, whereas neighbor nodes (`hop > 0`) MUST omit bulky metadata (`sha256`, `mtimeMs`) and non-exported/private symbols (retaining `path`, `language`, `extractor`, `imports`, and exported symbols only).
   - Setting `compact: false` MUST return full verbose nodes for backward compatibility.

5. **MCP Default Root Resolution & Actionable `ERR_TARGET_NOT_FOUND` Diagnostics (Issue #290)**:
   - `@aisdlc/mcp` MUST resolve the default workspace root with strict priority: explicit `params.root` -> explicit CLI `--root` -> `process.env.AISDLC_WORKSPACE_ROOT` -> MCP protocol `roots/list` (when client exposes roots capability and server is connected) -> `process.cwd()`, while strictly preserving FS-jail confinement (`allowExternalRoots` / `allowedRoots` / `resolveRoot`).
   - `ERR_TARGET_NOT_FOUND` error messages MUST include the effective resolved `root` and an actionable diagnostic hint when 0 source files or no `.aisdlc` directory are found in that root.

## Rationale

Addressing all five bottlenecks together makes `query_code_graph` reliable and token-efficient across polyglot and `.NET`/Blazor repositories: agents can discover callers and callees bidirectionally, index `.razor` views without `.NET` build-artifact noise, query by basename or case-insensitive symbol with real signatures and line numbers, receive compact subgraphs by default, and immediately diagnose workspace root mismatches when a target is not found.
