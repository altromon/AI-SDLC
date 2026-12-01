# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: product/requirements/FR-066-MULTILANG-GRAPH-RESOLUTION-001.md
# ID Requerimiento: FR-066-MULTILANG-GRAPH-RESOLUTION-001
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@FR-066-MULTILANG-GRAPH-RESOLUTION-001 @automated @regression
Feature: Multi-Language Code Graph Symbol Extraction & Inter-File Edge Resolution
  @nominal
  Scenario: Resolve inter-file edges and accurate edge kinds across supported languages
    Given a polyglot repository containing Python, Go (with go.mod), Rust, C/C++, Java, C#, and TypeScript (.mts/.cts and tsconfig.json paths) source files
    And a TypeScript file containing an "export ... from" re-export and a C++ file containing a relative '#include "local.h"'
    When the Code Graph engine indexes the repository and runs "resolveImportToNodePath"
    Then Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript imports resolve to their matching repository node paths
    And the C++ include edge is recorded with kind "include"
    And the TypeScript re-export edge is recorded with kind "re-export"
    And standard module imports are recorded with kind "import"

  @boundary
  Scenario: Extract relative Python imports, Go grouped imports, Rust braced uses, and multi-modifier fallback symbols
    Given a Python file with "from . import foo" where ast.ImportFrom.module is None and level is 1
    And a Go file parsed in fallback mode with grouped "import (...)" and PascalCase/camelCase "type ... struct" and "type ... interface" declarations
    And a Rust file with "pub mod sub;", "pub(crate) fn helper()", and "use crate::a::{b, c};"
    And a C# or Java file with "public sealed class" and same-line namespace-wrapped class declarations
    When the native and polyglot fallback adapters extract symbols and imports
    Then "PythonGraphAdapter" preserves the leading dot level and resolves "foo" relative to the importing package
    And Go structs and interfaces are classified accurately with PascalCase export visibility
    And Rust intra-crate "mod", "pub(crate)", and braced "use crate::a::{b, c}" references are extracted
    And "PolyglotFallbackAdapter" extracts multi-modifier and same-line namespace-wrapped classes with accurate exported visibility

  @invalid
  Scenario: Unresolvable imports and missing project manifests do not fabricate inter-file edges
    Given source files referencing non-existent local modules, external third-party packages, or missing/malformed "go.mod" and "tsconfig.json" files
    When the Code Graph engine indexes the files and invokes "resolveImportToNodePath"
    Then unresolvable references return null without throwing unhandled exceptions
    And no false inter-file edges are created in the Code Graph
