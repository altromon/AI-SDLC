---
id: UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
type: use-case
title: Multi-Language Code Graph Symbol & Edge Resolution
status: draft
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-066-MULTILANG-GRAPH-RESOLUTION
---

# UC-066-MULTILANG-CODE-GRAPH-RESOLUTION: Multi-Language Code Graph Symbol & Edge Resolution

## Summary
As an ACT-AI-AGENT
I want `CMP-065-CODE-GRAPH-CONTEXT-ENGINE` to extract language-accurate symbols, export visibility, and inter-file edge kinds across Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript
To obtain complete, trustworthy k-hop dependency subgraphs in polyglot repositories without false edges or missing cross-file links.

## Preconditions
- `[PRE-1]` The workspace is an initialized AI-SDLC repository with source files in supported languages indexed by `CMP-065-CODE-GRAPH-CONTEXT-ENGINE`.

## Main Flow
1. The Code Graph engine indexes source files using native language adapters or `PolyglotFallbackAdapter` (`SOURCE-PARSING`).
2. Each adapter extracts symbols with language-accurate kinds and export visibility plus import, module, using, include, and re-export directives (`SOURCE-PARSING -> EDGE-RESOLVING`).
3. `resolveImportToNodePath` resolves each intra-repo reference to a concrete file node path with accurate edge `kind` (`'import'`, `'include'`, `'re-export'`) so `query_code_graph` and `get_task_context` traverse accurate multi-language k-hop subgraphs (`EDGE-RESOLVING -> MULTILANG-GRAPH-RESOLVED`).

## Failure Conditions
- `[FAIL-1 -> PRE-1]` If an import, include, or using directive refers to an external package or non-existent intra-repository target, `resolveImportToNodePath` omits the edge without fabricating false links to unrelated files (`UNRESOLVED-REF-IGNORED`).

## Non-Functional Constraints
- **Zero False Edges & Determinism**: Edge resolution MUST be deterministic, offline-safe, and free of fabricated cross-file links.
