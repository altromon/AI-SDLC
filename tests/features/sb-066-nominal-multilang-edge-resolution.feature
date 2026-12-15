# language: en
# Source: specs/product/sb-066-nominal-multilang-edge-resolution.md
@SB-066-NOMINAL-MULTILANG-EDGE-RESOLUTION @automated @regression @UC-066-MULTILANG-CODE-GRAPH-RESOLUTION @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Resolve multi-language symbols, visibility, and inter-file edges accurately
  Scenario: Resolve multi-language symbols, visibility, and inter-file edges accurately
    Given polyglot repository files in Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript
    When CMP-065-CODE-GRAPH-CONTEXT-ENGINE indexes the files and invokes resolveImportToNodePath
    Then each adapter extracts accurate symbol kinds and export visibility including Go PascalCase and Rust pub modifiers
    And inter-file directives resolve to exact repository node paths with accurate edge kinds (import, include, re-export)
