# language: en
# Source: specs/product/sb-065-nominal-graph-and-context-pack.md
@SB-065-NOMINAL-GRAPH-AND-CONTEXT-PACK @automated @regression @UC-065-CODE-GRAPH-CONTEXT @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Build incremental code graph and pack minimal task context in one call
  Scenario: Build incremental code graph and pack minimal task context in one call
    Given an initialized AI-SDLC repository with source files and a valid TSK-* citing FR-*, CMP-*, ADR-*, SEC-REQ-*, or PRIV-REQ-*
    When query_code_graph or get_task_context is invoked with a bounded depth
    Then unchanged files reuse .aisdlc/cache/code-graph.json and modified files use native toolchains with polyglot-scanner fallback
    And the single response returns concise cited spec summaries and k-hop symbol signatures and edges without full file bodies
