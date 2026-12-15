---
id: TERM-066-MULTILANG-GRAPH-RESOLUTION
type: domain-term
title: Multi-Language Code Graph Symbol and Edge Resolution
status: draft
defined-in: BC-AGENT-INTERFACE
---

## Definition

Language-aware AST and fallback extraction paired with `resolveImportToNodePath` across Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript, preserving symbol kinds, export visibility, and accurate edge kinds (`import`, `include`, `re-export`).

## Distinguish From

Differs from naive regex or TypeScript-only import resolution that misses relative Python dots, Rust `mod`/`crate::` paths, Go `go.mod` prefixes, or fabricates edges to unrelated repository files.

## Usage

Used by `CMP-065-CODE-GRAPH-CONTEXT-ENGINE` so `query_code_graph` and `get_task_context` produce accurate k-hop dependency subgraphs in polyglot repositories.
