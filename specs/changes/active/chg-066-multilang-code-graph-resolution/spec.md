---
id: SPEC-CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
type: delivery-spec
change-id: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
profile: minor
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION"
  - "@automated"
---

# Delivery Specification: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION @functional @automated
Feature: Multi-Language Code Graph Symbol and Edge Resolution
  As an AI agent or human engineer querying the Code Graph
  I want accurate symbol extraction and inter-file edge resolution across TS/JS, Python, Go, Rust, C/C++, Java, and C#
  So that k-hop dependency subgraphs and task context packs reflect real repository relationships

  @nominal
  Scenario: DefaultCodeGraphService.query returns real edges and symbols for all 7 language families
    Given a polyglot repository with multi-file modules in TypeScript (.mts/.cts and tsconfig.json paths), Python, Go (with go.mod), Rust, C/C++, Java, and C#
    And a TypeScript file using "export ... from" and a C++ file using relative '#include "local.h"'
    When "DefaultCodeGraphService.query" is invoked with depth 1 for each language entry file
    Then each query returns real inter-file "edges" and language-accurate "symbols"
    And the C++ include edge has kind "include"
    And the TypeScript re-export edge has kind "re-export"
    And standard module imports have kind "import"

  @boundary
  Scenario: Adapters extract relative Python dot imports, Go grouped imports, Rust braced uses, and multi-modifier fallback classes
    Given a Python file with "from . import foo" where ast.ImportFrom.module is None and level is 1
    And a Go file with grouped "import (...)" and PascalCase/camelCase "type ... struct" and "type ... interface"
    And a Rust file with "pub mod sub;", "pub(crate) fn helper()", and "use crate::a::{b, c};"
    And a C# or Java file with "public sealed class" and same-line namespace-wrapped class declarations
    When the language adapters extract symbols and imports
    Then Python relative dot imports preserve leading dots and resolve to package files
    And Go structs, interfaces, and PascalCase exported visibility are classified accurately
    And Rust intra-crate "mod", "pub(crate)", and braced "use" targets are resolved
    And "PolyglotFallbackAdapter" extracts multi-modifier and same-line namespace classes with accurate "exported" flags

  @invalid
  Scenario: Unresolvable imports and malformed manifests do not produce false edges
    Given source files importing external packages or missing local targets alongside malformed "go.mod" or "tsconfig.json"
    When "resolveImportToNodePath" and "DefaultCodeGraphService.query" execute
    Then unresolvable references return null without throwing unhandled exceptions
    And no fabricated inter-file edges are emitted
```

---

## 2. Cybersecurity and Mitigation Scenarios (Abuse Scenarios)

```gherkin
@CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION @security @mitigation
Feature: FS-Jail Confinement for Multi-Language Import Resolution
  Scenario: Path traversal in import specifiers, #include directives, or tsconfig.json paths is rejected
    Given a repository file containing a traversal specifier such as "../../etc/passwd" or a "tsconfig.json" path alias escaping "repoRoot"
    When "resolveImportToNodePath" resolves the import candidate
    Then any candidate path escaping "repoRoot" is rejected by FS-Jail confinement
    And no node outside "repoRoot" is accessed or linked in the Code Graph
```
