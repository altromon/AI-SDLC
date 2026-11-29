---
id: FR-066-MULTILANG-GRAPH-RESOLUTION-001
type: requirement
version: "1.0.0"
schema-version: "1.0"
title: "Multi-Language Code Graph Symbol Extraction & Inter-File Edge Resolution"
status: draft
category: functional
derives-from:
  - UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
verifiable-by: cucumber-bdd
acceptance-format: gherkin
cucumber-tags:
  - "@FR-066-MULTILANG-GRAPH-RESOLUTION-001"
  - "@automated"
enforce-bdd-variants: true
supersedes: null
superseded-by: null
---

# FR-066-MULTILANG-GRAPH-RESOLUTION-001: Multi-Language Code Graph Symbol Extraction & Inter-File Edge Resolution

## 1. Normative Statement
Extending `CMP-065-CODE-GRAPH-CONTEXT-ENGINE`, the Code Graph engine MUST provide accurate multi-language symbol extraction, edge kind classification, and inter-file edge resolution (`resolveImportToNodePath`):

1. **Multi-Language Inter-File Edge Resolution (`resolveImportToNodePath`)**:
   - **Python**: Resolve `import pkg.mod`, `from pkg.sub import fn`, relative `.` and `..` imports, and package `__init__.py` targets to repository node paths.
   - **Go**: Resolve module-prefixed package directory imports using `go.mod` module paths or `go list` metadata.
   - **Rust**: Resolve `mod foo;`, `crate::`, `super::`, and `self::` module/item paths to intra-crate source files (`foo.rs` or `foo/mod.rs`).
   - **C/C++**: Resolve relative `#include "local.h"` from the importing file's directory and fall back to repository-root header paths.
   - **Java**: Resolve `import com.acme.Foo;` to matching `.../com/acme/Foo.java` node paths.
   - **C#**: Resolve `using App.Utils;` to files in matching namespace/directory structures.
   - **TypeScript/JavaScript**: Resolve `.mts` and `.cts` module extensions alongside `.ts`/`.tsx`/`.js`/`.jsx` and `tsconfig.json` `paths` aliases.
   - Unresolvable or external references MUST NOT produce fabricated inter-file edges to unrelated repository files.

2. **Accurate AST and Fallback Extraction**:
   - **`PythonGraphAdapter`**: Preserve `ast.ImportFrom.level` leading dots on relative imports and handle `from . import foo` where `node.module` is `None`.
   - **`GoGraphAdapter` & `PolyglotFallbackAdapter`**: Extract Go single-line and grouped `import (...)` statements in fallback mode; classify Go `type Name struct` and `type Name interface` accurately and compute `exported` visibility from Go PascalCase naming conventions.
   - **`RustGraphAdapter` & `PolyglotFallbackAdapter`**: Extract intra-crate `mod foo;`, `pub mod foo;`, and braced `use crate::a::{b, c};` statements in addition to external crate dependencies.
   - **`PolyglotFallbackAdapter`**: Support multi-modifier declarations (`public sealed/abstract/static/partial/final class`, `pub(crate)`/`pub(super)`), same-line namespace-wrapped classes, and language-accurate `exported` visibility for functions and methods.
   - **Edge `kind` Accuracy**: Emit `'include'` for C/C++ `#include` edges and `'re-export'` for TypeScript `export ... from` edges alongside `'import'` for standard imports.

---

## 2. Acceptance Criteria (Gherkin)

```gherkin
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
```

---

## 3. Revision History

| Version | Date | Author / Agent | Change Description | Change Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-11-29 | agent-product-analyst | Initial functional requirement for multi-language code graph symbol extraction and edge resolution | CHG-066 |
