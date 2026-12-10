---
id: SB-066-NOMINAL-MULTILANG-EDGE-RESOLUTION
type: structured-behaviour
title: Resolve multi-language symbols, visibility, and inter-file edges accurately
status: draft
illustrates:
  - UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-066-MULTILANG-GRAPH-RESOLUTION-LIFECYCLE
  transition: TR-066-RESOLVE-EDGES
given:
  - polyglot repository files in Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript
when: CMP-065-CODE-GRAPH-CONTEXT-ENGINE indexes the files and invokes resolveImportToNodePath
then:
  - each adapter extracts accurate symbol kinds and export visibility including Go PascalCase and Rust pub modifiers
  - inter-file directives resolve to exact repository node paths with accurate edge kinds (import, include, re-export)
uses-terms:
  - TERM-066-MULTILANG-GRAPH-RESOLUTION
---

## Intent

[COVERS: NOMINAL]
Verifies accurate multi-language symbol extraction, export visibility, and inter-file edge resolution across all 7 supported language families.

## Boundaries

Covers `TR-066-RESOLVE-EDGES` (`EDGE-RESOLVING -> MULTILANG-GRAPH-RESOLVED`) and `FR-066-MULTILANG-GRAPH-RESOLUTION-001`.
