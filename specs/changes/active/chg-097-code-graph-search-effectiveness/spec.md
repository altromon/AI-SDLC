---
id: SPEC-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
type: delivery-spec
change-id: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
profile: minor
handoff: HOF-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS"
  - "@automated"
citations:
  - id: UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:59e954f20ddfe716754c711d1efa4a0b94af97d69c0e79dd170139fd14e8006f
    comment: Primary use case.
  - id: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001
    digest: sha256:7b244e234163b4ec1b8116615e5eecbdbea4d7e30aff4ef58d95afc34f99206d
    comment: Normative functional requirements (cited by ID).
  - id: SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:6521fd0f16fbdb5642b4fc398a6aba837ba837d56c8ff71ec55586410007680c
    comment: Nominal structured behaviour.
  - id: SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS
    digest: sha256:65bb998afae0c79d280648cf0c5ff4271583892039d38376ed53d11c1c4dab53
    comment: Fail-closed unmatched target and root diagnostics behaviour.
  - id: CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
    digest: sha256:510ad53a4197625478b4f49b9de5438dc76a46363cc6f11f8b5d2575d373683a
    comment: Implementing architecture component.
---

# Delivery Specification: CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS

## 1. Catalog Scope & Traceability

| Category | Canonical ID | Action | Scope Reference |
| :--- | :--- | :--- | :--- |
| Use Case | `UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS` | `ADDED` | `specs/product/uc-097-code-graph-search-effectiveness.md` |
| Domain Term | `TERM-097-CODE-GRAPH-SEARCH-EFFECTIVENESS` | `ADDED` | `specs/product/term-097-code-graph-search-effectiveness.md` |
| Lifecycle | `LC-097-CODE-GRAPH-QUERY-LIFECYCLE` | `ADDED` | `specs/product/lc-097-code-graph-query-lifecycle.md` |
| Requirement | `FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001` | `ADDED` | Bidirectional traversal & C# multi-target resolution (#286), `.NET` exclusion & Razor indexing (#287), real signatures/lines & tiered matching (#288), compact output (#289), MCP root priority & diagnostics (#290) |
| Structured Behaviour | `SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS` | `ADDED` | `TR-097-COMPLETE` (`tests/features/sb-097-nominal-code-graph-search-effectiveness.feature`) |
| Structured Behaviour | `SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS` | `ADDED` | `TR-097-NOT-FOUND` (`tests/features/sb-097-fail-1-unmatched-target-and-root-diagnostics.feature`) |
| Architecture Component | `CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS` | `ADDED` | `specs/architecture/CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS.md` |

## 2. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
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
```

## 3. Security & Confinement Scenarios

```gherkin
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
```
