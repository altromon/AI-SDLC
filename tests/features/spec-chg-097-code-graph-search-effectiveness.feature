# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/changes/active/chg-097-code-graph-search-effectiveness/spec.md
# ID Requerimiento: SPEC-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS @FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001 @UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS @functional @automated
Feature: Code Graph Search Effectiveness Across Polyglot and .NET/Blazor Repositories
  As an ACT-AI-AGENT
  I want query_code_graph and CodeGraphService to traverse bidirectionally, resolve C# symbols accurately, index Razor without .NET build noise, match targets flexibly with real signatures, emit compact subgraphs, and resolve MCP workspace roots reliably
  So that I can locate callers, callees, and cross-language dependencies in one low-token call

  @nominal
  Scenario: Bidirectional k-hop traversal and C# namespace symbol cross-matching without self-loops (#286)
    Given a C# workspace where Caller.cs imports App.Services and references both BillingService and InvoiceRepository in Services/
    And Services/BillingService.cs also references same-namespace HelperService without importing itself
    When CodeGraphService.query is invoked for BillingService with direction "both", "in", and "out"
    Then direction "both" returns both incoming Caller.cs and outgoing HelperService edges with zero self-loops
    And direction "in" returns only incoming callers while direction "out" returns only outgoing dependencies

  @nominal
  Scenario: .NET build artifact directories are excluded while .razor and .cshtml files are indexed (#287)
    Given a repository containing bin/, obj/, TestResults/, StrykerOutput/, and .backup/ alongside Pages/Billing.razor and Views/Summary.cshtml
    When CodeGraphService.indexRepository indexes the workspace
    Then zero files from bin, obj, TestResults, StrykerOutput, or .backup are indexed
    And Billing.razor and Summary.cshtml are indexed with language "razor", extracted @page/@inherits/@using/@inject directives, @code symbols, and component references

  @nominal
  Scenario: PolyglotFallbackAdapter emits real truncated signatures with 1-indexed line numbers and resolveStartNodes applies tiered fallback (#288)
    Given a workspace containing C# and Go source files with multi-parameter methods and classes
    When CodeGraphService.query is invoked using exact basename, case-insensitive symbol name, and bounded substring queries
    Then matched symbols contain 1-indexed line numbers and real [UNTRUSTED_SRC] truncated signatures instead of synthetic function placeholders
    And tiered fallback resolves exact path, exact symbol, exact basename, case-insensitive exact, and bounded substring targets without exceeding the cap

  @nominal
  Scenario: Compact output mode trims hop > 0 neighbors while preserving full hop === 0 start nodes (#289)
    Given a multi-hop code graph with exported and non-exported symbols on both target and neighbor nodes
    When query_code_graph runs with default compact true and with explicit compact false
    Then compact true preserves full symbols and fields on hop 0 nodes while omitting sha256, mtimeMs, and non-exported symbols on hop > 0 neighbor nodes
    And compact false returns full verbose nodes with sha256, mtimeMs, and all symbols

  @nominal
  Scenario: MCP default root resolution follows deterministic priority and emits root-diagnostic ERR_TARGET_NOT_FOUND (#290)
    Given an MCP server configured with optional CLI --root, AISDLC_WORKSPACE_ROOT, and MCP client roots/list
    When query_code_graph is invoked with or without params.root
    Then effective root resolution follows params.root -> CLI --root -> AISDLC_WORKSPACE_ROOT -> MCP roots/list -> process.cwd()
    And an unmatched target returns ERR_TARGET_NOT_FOUND containing the effective resolved root and a diagnostic hint when zero source files or no .aisdlc directory exist

@CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS @security @mitigation @FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
Feature: FS-Jail Confinement and Anti-ReDoS Hygiene for Code Graph Search Effectiveness
  Scenario: AISDLC_WORKSPACE_ROOT and MCP roots/list cannot bypass allowExternalRoots or allowedRoots confinement
    Given an MCP server with allowExternalRoots set to false or a restricted allowedRoots list
    When AISDLC_WORKSPACE_ROOT or MCP roots/list points to a directory outside the confined workspace
    Then resolveRoot rejects the external root with a security violation error

  Scenario: Crafted Razor markup and long signatures execute in linear time with [UNTRUSTED_SRC] sanitization
    Given a .razor file containing long lines, prompt-injection markers, and nested markup
    When PolyglotFallbackAdapter extracts symbols and imports
    Then extraction completes in linear time with signatures bounded by MAX_SIGNATURE_CHARS and prefixed with [UNTRUSTED_SRC]
