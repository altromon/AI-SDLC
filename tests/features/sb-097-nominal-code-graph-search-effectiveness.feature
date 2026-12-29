# language: en
# Source: specs/product/sb-097-nominal-code-graph-search-effectiveness.md
@SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS @automated @regression @UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Resolve Root, Index Polyglot and Razor Files Without Build Artifacts, Match Targets Flexibly, Traverse Bidirectionally, and Emit Compact Subgraph
  Scenario: Resolve Root, Index Polyglot and Razor Files Without Build Artifacts, Match Targets Flexibly, Traverse Bidirectionally, and Emit Compact Subgraph
    Given a workspace containing C# (.cs) files sharing a namespace with cross-referenced exported symbols, Razor/Blazor (.razor and .cshtml) components with @page, @using, @inject, and @code blocks, and .NET build directories (bin, obj, TestResults, StrykerOutput, .backup)
    And an MCP server resolving its default root via priority (params.root -> CLI --root -> AISDLC_WORKSPACE_ROOT -> MCP roots/list -> process.cwd()) within FS-jail confinement
    When query_code_graph is invoked with a file basename or case-insensitive symbol name using default direction both and default compact true (or explicit compact false / direction in or out)
    Then .NET build directories are excluded while .razor and .cshtml files are indexed as language razor with extracted directives, @code symbols, and component/service references
    And PolyglotFallbackAdapter emits real truncated signatures and 1-indexed line numbers without synthetic function placeholders
    And C# namespace resolution links to all referenced namespace files without self-loops, and traverseKHop returns both incoming callers and outgoing imports when direction is both (or strictly incoming/outgoing for in/out)
    And under compact true, hop 0 target nodes preserve full symbols while hop > 0 neighbor nodes omit sha256, mtimeMs, and non-exported symbols; under compact false, full verbose nodes are returned and the lifecycle transitions to CGQ-COMPLETED
