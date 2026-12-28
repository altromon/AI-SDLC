---
id: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: spec-change-proposal
title: "Code Graph Search Effectiveness, Bidirectional Traversal, Razor Support, Compact Output, and Root Resolution"
status: draft
author: "agent-system-architect"
pdac-scope: cited
citations:
  - id: UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:59e954f20ddfe716754c711d1efa4a0b94af97d69c0e79dd170139fd14e8006f
    comment: Primary use case driving this increment.
  - id: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
    digest: sha256:7b244e234163b4ec1b8116615e5eecbdbea4d7e30aff4ef58d95afc34f99206d
    comment: Normative requirements covering Issues #286-#290.
  - id: SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:6521fd0f16fbdb5642b4fc398a6aba837ba837d56c8ff71ec55586410007680c
    comment: Nominal code-graph effectiveness scenario.
  - id: SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS
    digest: sha256:65bb998afae0c79d280648cf0c5ff4271583892039d38376ed53d11c1c4dab53
    comment: Fail-closed unmatched target and root diagnostics scenario.
  - id: CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:e78b579a09db2e381e613b777ef315545cfc2d8a54dca2ab94c86ed4af143bb8
    comment: Target architecture component.
---

# Change Proposal: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS

## 1. Motivation and Scope
Implements `UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS` and `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001` within `CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS` to resolve five high-impact bottlenecks in `CodeGraphService` and MCP `query_code_graph` (Issues #286–#290):
1. **Bidirectional Traversal & Accurate C# Namespace Resolution (#286)**: Add `direction?: 'both' | 'out' | 'in'` (default `'both'`) with a reverse/incoming edge index in `traverseKHop`, block false self-loops (`targetPath === fromPath`), and upgrade C# `using`/same-namespace resolution (`resolveCsharpUsingTargets`) to link all actually referenced `.cs` files via exported-symbol cross-matching.
2. **Exclude `.NET` Build Artifacts & Index `.razor`/`.cshtml` (#287)**: Extend `EXCLUDED_DIRS` with `bin`, `obj`, `TestResults`, `StrykerOutput`, and `.backup`; recognize `.razor`/`.cshtml` as `'razor'` and extract `@page`, `@inherits`, `@using`, `@inject`, `@code { ... }` symbols/methods, and component/service references in linear time with `[UNTRUSTED_SRC]` sanitization.
3. **Real Signatures, 1-Indexed Line Numbers & Tiered Target Matching (#288)**: Add `SymbolSignature.line?: number`, emit real truncated sanitized signatures in `PolyglotFallbackAdapter`, preserve `line` in `FsCodeGraphCache` sanitization, and implement 5-tier fallback matching (exact path -> exact symbol -> exact basename -> case-insensitive exact -> bounded case-insensitive substring) in `resolveStartNodes`.
4. **Compact Output Mode (#289)**: Add `compact?: boolean` (default `true` in MCP `query_code_graph`, optional in `CodeGraphService.query` / `queryMultiple`) so `hop === 0` target nodes retain full symbols/fields while `hop > 0` neighbor nodes omit `sha256`, `mtimeMs`, and non-exported symbols.
5. **MCP Default Root Resolution & Actionable `ERR_TARGET_NOT_FOUND` Diagnostics (#290)**: Resolve MCP default workspace roots with strict priority (`params.root` -> explicit CLI `--root` -> `AISDLC_WORKSPACE_ROOT` -> MCP `roots/list` -> `process.cwd()`) confined by `resolveRoot`, and enrich `ERR_TARGET_NOT_FOUND` with the effective resolved `root` and zero-files / missing-`.aisdlc` hints.

## 2. Evaluated External Dependencies
- None. Uses existing Node.js built-ins (`url.fileURLToPath`, `fs`, `path`), `@modelcontextprotocol/sdk` (`Server.listRoots()`), and `zod` already approved under `license-policy.yaml`.
