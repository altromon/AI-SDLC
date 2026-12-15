---
id: FR-066-MULTILANG-GRAPH-RESOLUTION-001
type: functional-requirement
title: Multi-Language Code Graph Symbol Extraction & Inter-File Edge Resolution
status: draft
derived-from:
  - UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-066-NOMINAL-MULTILANG-EDGE-RESOLUTION
  - scenario-ref: SB-066-FAIL-1-UNRESOLVABLE-EXTERNAL-REF
uses-terms:
  - TERM-066-MULTILANG-GRAPH-RESOLUTION
---

## Requirement
1. `resolveImportToNodePath` MUST resolve intra-repository imports across Python (packages, `__init__.py`, `.`/`..` relative), Go (`go.mod` / `go list` prefixes), Rust (`mod`, `crate::`, `super::`, `self::`), C/C++ (`#include` relative and repo-root), Java (`com.acme.Foo`), C# (`using App.Utils;`), and TypeScript/JavaScript (`.mts`/`.cts` and `tsconfig.json` `paths`) without fabricating edges for unresolvable/external references.
2. `PythonGraphAdapter`, `GoGraphAdapter`, `RustGraphAdapter`, and `PolyglotFallbackAdapter` MUST extract accurate symbol kinds, export visibility (Go PascalCase, Rust `pub`/`pub(crate)`/`pub(super)`), multi-modifier declarations, and edge kinds (`'import'`, `'include'`, `'re-export'`).

## Rationale
Ensures polyglot repositories get accurate k-hop code subgraphs without missing intra-repo edges or fabricated cross-file dependencies.
