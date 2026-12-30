---
id: CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: component
title: Code Graph Search Effectiveness, Bidirectional Traversal, Razor Indexing, Compact Projection, and MCP Root Resolver
status: proposed
version: 1.0.0
schema-version: '1.0'
level: 2
bounded-context: BC-AGENT-INTERFACE
parent-component: CMP-CORE
implementation-type: dll
implements-use-cases:
  - UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
satisfies-requirements:
  - FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
hosted-in-enclave: SEC-ENC-DMZ
interfaces:
  - name: BidirectionalCodeGraphEngine
    protocol: In-Process API
  - name: PolyglotRazorSignatureExtractor
    protocol: In-Process API
  - name: CsharpMultiTargetImportResolver
    protocol: In-Process API
  - name: RootAwareMcpCodeGraphAdapter
    protocol: IPC
supersedes: null
superseded-by: null
citations:
  - id: UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:59e954f20ddfe716754c711d1efa4a0b94af97d69c0e79dd170139fd14e8006f
    comment: Primary use case driving code graph search effectiveness across @aisdlc/core and @aisdlc/mcp.
  - id: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
    digest: sha256:7b244e234163b4ec1b8116615e5eecbdbea4d7e30aff4ef58d95afc34f99206d
    comment: Functional requirements covering Issues #286-#290.
verification:
  - id: ARCH-VER-CMP-097-01
    kind: contract-test
    rule: "Code graph search effectiveness provides bidirectional traversal and accurate import resolution."
    verified-by-tests:
      - packages/core/tests/code-graph-effectiveness.spec.ts
architecture-boundaries:
  source-paths:
    - packages/core/src/code-graph/code-graph-service.ts
    - packages/core/src/code-graph/import-resolver.ts
  forbidden-dependencies:
    - packages/cli/src/**
    - packages/mcp/src/**
---

# CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS: Code Graph Search Effectiveness, Bidirectional Traversal, Razor Indexing, Compact Projection, and MCP Root Resolver

## 1. Responsibility & Hexagonal Boundaries
Extends the Code Graph Context Engine (`CMP-065-CODE-GRAPH-CONTEXT-ENGINE`) as a level-2 subcomponent of `CMP-CORE` within `BC-AGENT-INTERFACE`, fulfilling `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001` (`SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS`, `SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS`) across `@aisdlc/core` and `@aisdlc/mcp`:

- **Driving Adapters (`@aisdlc/mcp`)**:
  - `packages/mcp/src/tools/code-graph.ts`: Exposes `query_code_graph` with `direction?: 'both' | 'out' | 'in'` (default `'both'`) and `compact?: boolean` (default `true`), delegating to `DefaultCodeGraphService.query`.
  - `packages/mcp/src/tools/security.ts`, `packages/mcp/src/server.ts`, `packages/mcp/src/cli.ts`: Resolves the effective workspace root with deterministic priority (`params.root` -> explicit CLI `--root` -> `process.env.AISDLC_WORKSPACE_ROOT` -> MCP protocol `roots/list` -> `process.cwd()`) while preserving `resolveRoot` / `allowedRoots` / `allowExternalRoots` FS-jail confinement.
- **Application Core (`@aisdlc/core`)**:
  - **Domain Contracts (`packages/core/src/code-graph/types.ts`)**: Adds `CodeGraphDirection`, `CodeGraphQueryOptions`, `SymbolSignature.line?: number`, `CODE_GRAPH_LIMITS.MAX_SUBSTRING_START_NODES`, and optional neighbor metadata fields (`mtimeMs?`, `sha256?`) for compact projection while keeping `CodeGraphService.query(repoRoot, target, depthOrOptions)` backward-compatible.
  - **Bidirectional Graph & Compact Engine (`packages/core/src/code-graph/code-graph-service.ts`)**: Excludes `.NET` build/artifact directories (`bin`, `obj`, `TestResults`, `StrykerOutput`, `.backup`), recognizes `.razor`/`.cshtml` as `'razor'`, implements 5-tier start-node fallback in `resolveStartNodes`, builds a reverse/incoming edge index with self-loop prevention (`targetPath === fromPath`), supports `direction: 'both' | 'out' | 'in'` in `traverseKHop`, projects compact neighbor nodes (`hop > 0`) via `projectCompactNode`, and enriches `ERR_TARGET_NOT_FOUND` with effective root and zero-files / missing-`.aisdlc` diagnostics.
  - **Multi-Target C# & Razor Import Resolver (`packages/core/src/code-graph/import-resolver.ts`)**: Adds `resolveImportTargets`, `resolveCsharpUsingTargets`, and `resolveSameNamespaceCsharpTargets` cross-matching exported symbols in candidate `.cs` files against source identifier tokens (preserving `resolveImportTarget` and `resolveCsharpUsing` for backward compatibility) plus Razor `@using`/`@inject`/`@inherits`/component reference resolution.
  - **Polyglot & Razor Signature Extractor (`packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`, `packages/core/src/code-graph/cache/fs-code-graph-cache.ts`)**: Extracts real truncated signatures (sanitized with `[UNTRUSTED_SRC]` and `MAX_SIGNATURE_CHARS`) and 1-indexed `line` numbers for polyglot symbols, indexes `.razor`/`.cshtml` files in linear time (`@page`, `@inherits`, `@using`, `@inject`, `@code { ... }`, component references), and preserves `line` in `sanitizeSymbols`.
- **Driven Adapters**: Local repository filesystem confined via `assertConfinedPath` and `FsCodeGraphCache` (`.aisdlc/cache/code-graph.json`), plus MCP client `roots/list` transport capability when connected.

## 2. Component Interaction Diagram

```mermaid
flowchart LR
    CLI["packages/mcp/src/cli.ts\n(--root explicit flag)"] --> SRV["packages/mcp/src/server.ts\n(McpServer + roots/list hook)"]
    SRV --> SEC["packages/mcp/src/tools/security.ts\n(resolveEffectiveDefaultRoot\n+ resolveRoot FS-jail)"]
    SEC --> TOOL["packages/mcp/src/tools/code-graph.ts\n(query_code_graph:\ndirection='both', compact=true)"]
    TOOL --> SVC["packages/core/src/code-graph/code-graph-service.ts\n(resolveStartNodes tiered,\nbuildReverseEdgeIndex,\ntraverseKHop, projectCompactNode)"]
    SVC --> ADP["adapters/polyglot-fallback-adapter.ts\n(real signatures, line#,\n.razor/.cshtml extractor)"]
    SVC --> RES["import-resolver.ts\n(resolveImportTargets,\nC# symbol cross-matching)"]
    SVC --> CACHE["cache/fs-code-graph-cache.ts\n(sanitizeSymbols preserving line)"]
```

## 3. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-28 | agent-system-architect | Initial component specification extending CMP-065 across @aisdlc/core and @aisdlc/mcp | CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS |
