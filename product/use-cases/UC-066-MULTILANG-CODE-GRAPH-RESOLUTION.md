---
id: UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
type: use-case
version: "1.0.0"
schema-version: "1.0"
title: "Multi-Language Code Graph Symbol & Edge Resolution"
status: draft
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
supersedes: null
superseded-by: null
---

# UC-066-MULTILANG-CODE-GRAPH-RESOLUTION: Multi-Language Code Graph Symbol & Edge Resolution

## 1. Intent and Outcome
Extend the Code Graph engine (`CMP-065-CODE-GRAPH-CONTEXT-ENGINE`) with accurate, language-aware symbol extraction and inter-file edge resolution across Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript. By resolving language-specific import, module, using, and include directives to repository node paths and preserving language-accurate visibility, symbol kinds, and edge kinds (`import`, `include`, `re-export`), AI agents and engineers obtain complete, trustworthy k-hop dependency subgraphs in polyglot repositories without false edges or missing cross-file links.

## 2. Preconditions
- The workspace is an initialized AI-SDLC repository with source files in one or more supported languages (TypeScript/JavaScript, Python, Go, Rust, C/C++, Java, C#).
- `CMP-065-CODE-GRAPH-CONTEXT-ENGINE` is available to index files via native AST adapters or `PolyglotFallbackAdapter`.

## 3. Main Flow
1. The Code Graph engine indexes source files using native language adapters (`PythonGraphAdapter`, `GoGraphAdapter`, `RustGraphAdapter`, TypeScript compiler/AST) or `PolyglotFallbackAdapter` when native toolchains are unavailable or for Java/C#.
2. Each adapter extracts symbols with language-accurate kinds (`struct`, `interface`, `class`, `function`, `method`) and export visibility (such as Go PascalCase export rules, Rust `pub` / `pub(crate)` / `pub(super)`, and multi-modifier or same-line namespace-wrapped declarations).
3. Each adapter extracts import, module, using, include, and re-export statements—preserving Python `ast.ImportFrom.level` dots (including `from . import foo`), Go single and grouped `import (...)` blocks, Rust intra-crate `mod`/`pub mod` and braced `use crate::a::{b, c}`, C/C++ `#include`, and TypeScript `export ... from`—and assigns the accurate edge `kind` (`'import'`, `'include'`, or `'re-export'`).
4. `resolveImportToNodePath` resolves each extracted reference to a concrete repository file node path using language-specific rules (Python package/`__init__.py` and relative `.`/`..` imports, Go `go.mod`/`go list` module prefixes, Rust `mod`/`crate::`/`super::`/`self::`, C/C++ relative and repo-root headers, Java `com.acme.Foo` to `.../com/acme/Foo.java`, C# `using App.Utils;` to matching namespace/directory files, and TS/JS `.mts`/`.cts` extensions and `tsconfig.json` `paths`).
5. Resolved inter-file edges are stored in the Code Graph so `query_code_graph` and `get_task_context` traverse accurate multi-language k-hop subgraphs.

## 4. Revision History

| Version | Date | Author / Agent | Change Description | Change Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-11-29 | agent-product-analyst | Initial Use Case definition for Multi-Language Code Graph Symbol & Edge Resolution | CHG-066 |
