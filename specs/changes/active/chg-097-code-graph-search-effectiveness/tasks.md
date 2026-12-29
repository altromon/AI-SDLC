---
id: TSK-PLAN-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: task-plan
change-id: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
title: 'Verifiable Tasks Breakdown: Code Graph Search Effectiveness, Bidirectional Traversal, Razor Support, Compact Output, and Root Resolution'
version: 1.0.1
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 5
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-097-01
    title: Extend Code Graph Domain Types, Cache Sanitization, O(N) C# Multi-Target Symbol Resolution, and Pure In-Memory Bidirectional k-Hop Traversal (#286, B2, B4)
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
      - CsharpMultiTargetImportResolver.buildGraphLookupIndex
      - CsharpMultiTargetImportResolver.extractIdentifierTokens
      - CsharpMultiTargetImportResolver.resolveCsharpUsingTargets
      - CsharpMultiTargetImportResolver.resolveSameNamespaceCsharpTargets
      - CsharpMultiTargetImportResolver.resolveImportTargets
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm run typecheck && pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/core/tests/import-resolver.spec.ts packages/core/tests/code-graph-cache.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-097-02
    title: Exclude .NET Build Artifact Directories and Implement Dedicated Linear-Time Razor/Blazor Extractor (razor-extractor.ts) with Strict Sanitization (#287, B3, B4, A1)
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
      - PolyglotRazorSignatureExtractor.extractRazorCodeBlocks
      - PolyglotRazorSignatureExtractor.extractRazorComponentRefs
      - PolyglotRazorSignatureExtractor.extractRazorFile
      - PolyglotRazorSignatureExtractor.PolyglotFallbackAdapter.extract
      - CsharpMultiTargetImportResolver.resolveRazorReferenceTargets
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/core/tests/import-resolver.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-097-03
    title: Emit Real Truncated Signatures with Exact 1-Indexed Line Numbers (Map-Preserving) and 5-Tier Target Matching with Tier-5 Min Length (#288, B3, A2)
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
      command-or-criteria: pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/core/tests/code-graph-cache.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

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
      command-or-criteria: pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/mcp/tests/mcp-code-graph.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-097-05
    title: Implement Priority MCP Root Resolution with Symlink/UNC FS-Jail Confinement, Home-Dir-Redacted ERR_TARGET_NOT_FOUND Diagnostics, and Full BDD/Gate Verification (#290, B1, B5, A3)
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
    status: COMPLETED
supersedes: null
superseded-by: null
---

# Verifiable Tasks Breakdown: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS

All tasks trace to `UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`, `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001`, `SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS`, `SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS`, and `CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`.

| Task ID | Target Files & Scope | Autonomy | Acceptance Criteria & Verification |
| :--- | :--- | :---: | :--- |
| `TSK-097-01` | `packages/core/src/code-graph/types.ts`, `cache/fs-code-graph-cache.ts`, `import-resolver.ts`, `code-graph-service.ts` — Add `CodeGraphDirection`, `CodeGraphQueryOptions`, `SymbolSignature.line`, control/fence sanitization in cache, $O(N)$ `buildGraphLookupIndex`, `resolveCsharpUsingTargets` / `resolveSameNamespaceCsharpTargets` / `resolveImportTargets`, bounded lazy `buildSourceIdentifiersMap` outside `traverseKHop`, conditional `buildReverseEdgeIndex` (`depth > 0 && in/both`), pure in-memory bidirectional `traverseKHop`, self-loop guard, preserving `enqueueSpecifiers`/`enqueueNeighbors`/`resolveImportTarget`/`resolveCsharpUsing` | `AUTONOMOUS` | Bidirectional `both`/`in`/`out` traversal returns callers and callees with zero self-loops; C# namespace imports link all referenced `.cs` files in $O(N)$; `pnpm run typecheck && pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/core/tests/import-resolver.spec.ts packages/core/tests/code-graph-cache.spec.ts` passes |
| `TSK-097-02` | `packages/core/src/code-graph/code-graph-service.ts`, `adapters/razor-extractor.ts`, `adapters/polyglot-fallback-adapter.ts`, `import-resolver.ts` — Exclude `bin`, `obj`, `TestResults`, `StrykerOutput`, `.backup`; detect `.razor`/`.cshtml` as `'razor'`; dedicated `razor-extractor.ts` with multi-block string/comment-aware `@code`/`@functions` scanner, C# visibility classification, filename-derived exported component symbol, strict `SAFE_IDENTIFIER_REGEX`, and `@page`/imports prompt-injection sanitization | `AUTONOMOUS` | `.NET` artifact dirs excluded; `.razor`/`.cshtml` indexed as `'razor'` with directives, `@code` symbols, filename component symbol, and sanitized component/service edges; `pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/core/tests/import-resolver.spec.ts` passes |
| `TSK-097-03` | `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`, `code-graph-service.ts` — Preserve exact 1-indexed line numbers via `.map()` (not `.filter()`), extract real truncated `[UNTRUSTED_SRC]` declaration signatures, and implement 5-tier fallback in `resolveStartNodes` (`normTarget.length >= 3` for Tier 5 substring, capped at `10`) | `AUTONOMOUS` | Zero synthetic `function <name>()` placeholders; exact 1-indexed `line` persisted through cache sanitization even with long lines; tiered fallback matches basename/case-insensitive/substring (`len >= 3`) within cap; `pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/core/tests/code-graph-cache.spec.ts` passes |
| `TSK-097-04` | `packages/core/src/code-graph/code-graph-service.ts`, `packages/mcp/src/tools/code-graph.ts` — Implement `projectCompactNode` (preserve full `hop === 0`, trim `sha256`/`mtimeMs`/non-exported symbols on `hop > 0`); expose `direction` (default `'both'`) and `compact` (default `true`) on MCP `query_code_graph` | `AUTONOMOUS` | `compact: true` trims `hop > 0` neighbors and reduces payload size; `compact: false` preserves full verbose nodes; `pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/mcp/tests/mcp-code-graph.spec.ts` passes |
| `TSK-097-05` | `packages/mcp/src/cli.ts`, `packages/mcp/src/server.ts`, `packages/mcp/src/tools/security.ts`, `packages/core/src/code-graph/code-graph-service.ts` — Priority MCP root resolution (`params.root` -> CLI `--root` -> `AISDLC_WORKSPACE_ROOT` -> MCP `roots/list` with `file:` + empty/`localhost` + anti-UNC/anti-`\0` checks -> `process.cwd()`), nearest-ancestor `fs.realpathSync` symlink confinement in `assertWithinRoot`/`checkAllowedRoots`, resolved `targetRoot` passed to `handleToolError`, `<HOME>`-redacted & target-sanitized `ERR_TARGET_NOT_FOUND`, BDD steps (`sb-097-*`), and full gate verification | `AUTONOMOUS` | Root priority, UNC/symlink FS-jail confinement, and `<HOME>`-redacted `ERR_TARGET_NOT_FOUND` verified; `pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:all` all exit `0` |
