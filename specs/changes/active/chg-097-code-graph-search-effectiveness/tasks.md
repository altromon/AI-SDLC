---
id: TSK-PLAN-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: task-plan
change-id: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
title: 'Verifiable Tasks Breakdown: Code Graph Search Effectiveness, Bidirectional Traversal, Razor Support, Compact Output, and Root Resolution'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 5
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-097-01
    title: Extend Code Graph Domain Types, Cache Line Sanitization, C# Multi-Target Symbol Resolution, and Bidirectional k-Hop Traversal (#286)
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    implements-components:
      - CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    satisfies-requirements:
      - FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
    implements-contracts:
      - BidirectionalCodeGraphEngine.buildReverseEdgeIndex
      - BidirectionalCodeGraphEngine.traverseKHop
      - BidirectionalCodeGraphEngine.DefaultCodeGraphService.query
      - CsharpMultiTargetImportResolver.extractIdentifierTokens
      - CsharpMultiTargetImportResolver.resolveCsharpUsingTargets
      - CsharpMultiTargetImportResolver.resolveSameNamespaceCsharpTargets
      - CsharpMultiTargetImportResolver.resolveImportTargets
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm run typecheck && pnpm test -- packages/core/tests/code-graph
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-097-02
    title: Exclude .NET Build Artifact Directories and Implement Linear-Time Razor/Blazor (.razor, .cshtml) Indexing (#287)
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-097-01
    implements-components:
      - CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    satisfies-requirements:
      - FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
    implements-contracts:
      - PolyglotRazorSignatureExtractor.extractRazorDirectives
      - PolyglotRazorSignatureExtractor.extractRazorCodeBlock
      - PolyglotRazorSignatureExtractor.extractRazorComponentRefs
      - PolyglotRazorSignatureExtractor.PolyglotFallbackAdapter.extract
      - CsharpMultiTargetImportResolver.resolveRazorReferenceTargets
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/code-graph
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-097-03
    title: Emit Real Truncated Signatures with 1-Indexed Line Numbers in PolyglotFallbackAdapter and Implement 5-Tier Target Matching in resolveStartNodes (#288)
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-097-02
    implements-components:
      - CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    satisfies-requirements:
      - FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
    implements-contracts:
      - PolyglotRazorSignatureExtractor.extractDeclarationSignature
      - PolyglotRazorSignatureExtractor.PolyglotFallbackAdapter.extract
      - BidirectionalCodeGraphEngine.resolveStartNodes
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/code-graph
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-097-04
    title: Implement Compact Subgraph Projection (projectCompactNode) and Expose direction/compact Parameters on MCP query_code_graph (#289)
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-097-03
    implements-components:
      - CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    satisfies-requirements:
      - FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
    implements-contracts:
      - BidirectionalCodeGraphEngine.projectCompactNode
      - BidirectionalCodeGraphEngine.traverseKHop
      - BidirectionalCodeGraphEngine.DefaultCodeGraphService.queryMultiple
      - RootAwareMcpCodeGraphAdapter.registerQueryCodeGraphTool
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/code-graph packages/mcp/tests
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-097-05
    title: Implement Priority-Ordered MCP Root Resolution with FS-Jail Confinement, Actionable ERR_TARGET_NOT_FOUND Diagnostics, and Full BDD/Gate Verification (#290)
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-097-04
    implements-components:
      - CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    satisfies-requirements:
      - FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
      - UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    implements-contracts:
      - RootAwareMcpCodeGraphAdapter.parseMcpCliArgs
      - RootAwareMcpCodeGraphAdapter.queryMcpClientRoot
      - RootAwareMcpCodeGraphAdapter.resolveEffectiveTargetRoot
      - BidirectionalCodeGraphEngine.formatTargetNotFoundError
    verification:
      method: quality-gate
      command-or-criteria: pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:all
    assigned-to: agent-developer
    status: PENDING
supersedes: null
superseded-by: null
---

# Verifiable Tasks Breakdown: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS

All tasks trace to `UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`, `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001`, `SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS`, `SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS`, and `CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`.

| Task ID | Target Files & Scope | Autonomy | Acceptance Criteria & Verification |
| :--- | :--- | :---: | :--- |
| `TSK-097-01` | `packages/core/src/code-graph/types.ts`, `cache/fs-code-graph-cache.ts`, `import-resolver.ts`, `code-graph-service.ts` — Add `CodeGraphDirection`, `CodeGraphQueryOptions`, `SymbolSignature.line`, `resolveCsharpUsingTargets` / `resolveSameNamespaceCsharpTargets` / `resolveImportTargets`, reverse-edge index, bidirectional `traverseKHop`, self-loop guard (`targetPath === fromPath`) | `AUTONOMOUS` | Bidirectional `both`/`in`/`out` traversal returns callers and callees with zero self-loops; C# namespace imports link all referenced `.cs` files; `pnpm run typecheck && pnpm test -- packages/core/tests/code-graph` passes |
| `TSK-097-02` | `packages/core/src/code-graph/code-graph-service.ts`, `adapters/polyglot-fallback-adapter.ts`, `import-resolver.ts` — Exclude `bin`, `obj`, `TestResults`, `StrykerOutput`, `.backup`; detect `.razor`/`.cshtml` as `'razor'`; extract `@page`, `@inherits`, `@using`, `@inject`, `@code { ... }`, and component refs in linear time with `[UNTRUSTED_SRC]` sanitization | `AUTONOMOUS` | `.NET` artifact dirs excluded; `.razor`/`.cshtml` indexed as `'razor'` with directives, `@code` symbols, and component/service edges; `pnpm test -- packages/core/tests/code-graph` passes |
| `TSK-097-03` | `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`, `code-graph-service.ts` — Extract real truncated `[UNTRUSTED_SRC]` declaration signatures + 1-indexed `line` numbers; implement 5-tier fallback in `resolveStartNodes` (exact path -> exact symbol -> exact basename -> case-insensitive exact -> bounded substring capped at 10) | `AUTONOMOUS` | Zero synthetic `function <name>()` placeholders; 1-indexed `line` persisted through cache sanitization; tiered fallback matches basename/case-insensitive/substring within cap; `pnpm test -- packages/core/tests/code-graph` passes |
| `TSK-097-04` | `packages/core/src/code-graph/code-graph-service.ts`, `packages/mcp/src/tools/code-graph.ts` — Implement `projectCompactNode` (preserve full `hop === 0`, trim `sha256`/`mtimeMs`/non-exported symbols on `hop > 0`); expose `direction` (default `'both'`) and `compact` (default `true`) on MCP `query_code_graph` | `AUTONOMOUS` | `compact: true` trims `hop > 0` neighbors and reduces payload size; `compact: false` preserves full verbose nodes; `pnpm test -- packages/core/tests/code-graph packages/mcp/tests` passes |
| `TSK-097-05` | `packages/mcp/src/cli.ts`, `packages/mcp/src/server.ts`, `packages/mcp/src/tools/security.ts`, `packages/core/src/code-graph/code-graph-service.ts` — Priority MCP root resolution (`params.root` -> CLI `--root` -> `AISDLC_WORKSPACE_ROOT` -> MCP `roots/list` -> `process.cwd()`) strictly confined by `resolveRoot`; root-diagnostic `ERR_TARGET_NOT_FOUND`; BDD steps (`sb-097-*`) & full verification | `AUTONOMOUS` | Root priority & FS-jail confinement verified; `ERR_TARGET_NOT_FOUND` includes effective root and diagnostic hint; `pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:all` all exit `0` |
