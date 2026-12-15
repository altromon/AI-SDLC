# language: en
# Source: specs/product/sb-066-fail-1-unresolvable-external-ref.md
@SB-066-FAIL-1-UNRESOLVABLE-EXTERNAL-REF @automated @regression @UC-066-MULTILANG-CODE-GRAPH-RESOLUTION @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Do not fabricate inter-file edges for external or unresolvable references
  Scenario: Do not fabricate inter-file edges for external or unresolvable references
    Given a source file importing an external third-party package or missing intra-repo module
    When resolveImportToNodePath evaluates the directive
    Then resolveImportToNodePath returns null and no false inter-file edge is added to unrelated repository files
