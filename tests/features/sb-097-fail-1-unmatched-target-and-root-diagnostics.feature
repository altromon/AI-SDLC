# language: en
# Source: specs/product/sb-097-fail-1-unmatched-target-and-root-diagnostics.md
@SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS @automated @regression @UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Emit Root-Diagnostic ERR_TARGET_NOT_FOUND When Target Is Unmatched Across All Fallback Tiers
  Scenario: Emit Root-Diagnostic ERR_TARGET_NOT_FOUND When Target Is Unmatched Across All Fallback Tiers
    Given an MCP server whose effective resolved root contains either zero indexed source files (e.g. a cwd mismatch with no .aisdlc directory) or source files that do not match the requested target
    When query_code_graph is invoked with a target that fails exact path/symbol, exact basename, case-insensitive exact, and bounded case-insensitive substring matching
    Then resolveStartNodes returns zero matched start nodes and transitions to CGQ-TARGET-NOT-FOUND
    And the error response emits ERR_TARGET_NOT_FOUND including the effective resolved root path and an actionable diagnostic hint whenever zero source files or no .aisdlc directory are present in that root
