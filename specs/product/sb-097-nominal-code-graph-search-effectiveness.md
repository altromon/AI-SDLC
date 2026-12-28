---
id: SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: structured-behaviour
title: Resolve Root, Index Polyglot and Razor Files Without Build Artifacts, Match Targets Flexibly, Traverse Bidirectionally, and Emit Compact Subgraph
status: draft
illustrates:
  - UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-097-CODE-GRAPH-QUERY-LIFECYCLE
  transition: TR-097-COMPLETE
given:
  - a workspace containing C# (.cs) files sharing a namespace with cross-referenced exported symbols, Razor/Blazor (.razor and .cshtml) components with @page, @using, @inject, and @code blocks, and .NET build directories (bin, obj, TestResults, StrykerOutput, .backup)
  - an MCP server resolving its default root via priority (params.root -> CLI --root -> AISDLC_WORKSPACE_ROOT -> MCP roots/list -> process.cwd()) within FS-jail confinement
when: query_code_graph is invoked with a file basename or case-insensitive symbol name using default direction both and default compact true (or explicit compact false / direction in or out)
then:
  - .NET build directories are excluded while .razor and .cshtml files are indexed as language razor with extracted directives, @code symbols, and component/service references
  - PolyglotFallbackAdapter emits real truncated signatures and 1-indexed line numbers without synthetic function placeholders
  - C# namespace resolution links to all referenced namespace files without self-loops, and traverseKHop returns both incoming callers and outgoing imports when direction is both (or strictly incoming/outgoing for in/out)
  - under compact true, hop 0 target nodes preserve full symbols while hop > 0 neighbor nodes omit sha256, mtimeMs, and non-exported symbols; under compact false, full verbose nodes are returned and the lifecycle transitions to CGQ-COMPLETED
uses-terms:
  - TERM-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
---


## Intent

[COVERS: NOMINAL]
Verifies end-to-end code-graph search effectiveness across bidirectional traversal, C# namespace symbol cross-matching, `.NET` artifact exclusion, Razor/Blazor indexing, real signatures with line numbers, tiered target matching, compact vs verbose output, and MCP root resolution priority.

## Boundaries

Covers `TR-097-COMPLETE` (`CGQ-RESOLVING -> CGQ-COMPLETED`) on `LC-097-CODE-GRAPH-QUERY-LIFECYCLE` and `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001`.
