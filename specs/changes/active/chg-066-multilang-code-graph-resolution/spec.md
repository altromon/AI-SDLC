---
id: SPEC-CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
type: delivery-spec
change-id: CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION
profile: minor
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION"
  - "@automated"
citations:
  - id: UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
    digest: sha256:f08675d2a100e9a31ce854a0dcef0a8f425cf98097e550d272ba8a4f54f03942
  - id: FR-066-MULTILANG-GRAPH-RESOLUTION-001
    digest: sha256:560db345ff073a5ef6412eda9395e5cbadd41cc4b6fc1f64df676786bb645524
pdac-scope: cited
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
    Then each query returns real inter-file "edges" and language-accurate "symbols" using only the in-memory "nodes" map without disk directory scans
    And the C++ include edge has kind "include"
    And the TypeScript re-export edge has kind "re-export" via dedicated "reexports" metadata without colliding with import specifiers
    And standard module imports have kind "import"
    And cached CodeGraphDocument artifacts use schema version "1.1" so stale "1.0" caches invalidate cleanly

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
Feature: FS-Jail Confinement, Prototype-Pollution Defense, and ReDoS Protection
  Scenario: Path traversal, drive prefixes, and null bytes in specifiers or manifests are rejected before path join
    Given a repository file containing traversal specifiers such as "../../etc/passwd", "\0", leading "/", or Windows drive prefixes "C:\\Windows\\System32"
    And a "tsconfig.json" with a path alias escaping "repoRoot", an "extends" traversal reference, or prototype-pollution keys ("__proto__", "constructor", "prototype")
    When "resolveImportToNodePath" and manifest loading execute under "assertConfinedPath" and "MAX_FILE_BYTES"
    Then backslash normalization and rejection of "\0", "..", leading "/", and Windows drive prefixes occur before any "path.posix.join" or "Object.hasOwn" lookup
    And "tsConfigPaths" uses a null-prototype map filtering "FORBIDDEN_PROTO_KEYS" and ignoring unguarded "extends" traversal
    And no node outside "repoRoot" is accessed or linked in the Code Graph

  @boundary
  Scenario: Adapters process large minified or adversarial inputs in linear time without ReDoS
    Given an adversarial or minified source file exceeding "MAX_LINE_CHARS" with deeply repeated braces, modifiers, or import tokens
    When "PolyglotFallbackAdapter", "GoGraphAdapter", and "RustGraphAdapter" extract symbols and imports
    Then extraction completes in linear time without catastrophic regex backtracking
    And lines exceeding "MAX_LINE_CHARS" are safely bounded without crashing or hanging
```
