---
id: UC-065-CODE-GRAPH-CONTEXT
type: use-case
title: Code Graph Repo-Map & Task Context Packer
status: draft
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-065-CODE-GRAPH-CONTEXT
---

# UC-065-CODE-GRAPH-CONTEXT: Code Graph Repo-Map & Task Context Packer

## Summary
As an ACT-AI-AGENT
I want to maintain an incremental local Code Graph cached in `.aisdlc/cache/code-graph.json` and pack a task's minimal specification subgraph together with its bounded k-hop code subgraph in a single `get_task_context(taskId, depth?)` call
To inspect codebase structure and task-specific specification context with minimal token consumption.

## Preconditions
- `[PRE-1]` The workspace is an initialized AI-SDLC repository with specifications in `specs/` / `product/`, source code tracked inside `repoRoot`, and `.aisdlc/cache/` gitignored.

## Main Flow
1. The agent or CLI triggers Code Graph construction or update via `query_code_graph` or `get_task_context` (`CACHE-VALIDATING -> GRAPH-INDEXING`).
2. The Code Graph engine validates per-file `mtime` and content hashes in `.aisdlc/cache/code-graph.json`, incrementally re-indexing only new or modified files using native toolchains (TS, Python, Go, Rust, C/C++) with automatic `polyglot-scanner` fallback.
3. `query_code_graph(target, depth?)` traverses import/dependency edges up to `depth` hops and returns bounded symbol signatures and edges without full file bodies (`GRAPH-INDEXING -> CONTEXT-PACKING`).
4. `get_task_context(taskId, depth?)` resolves `TSK-*`, extracts concise summaries of cited `FR-*`, `CMP-*`, `ADR-*`, `SEC-REQ-*`, and `PRIV-REQ-*` artifacts, and merges them with the bounded k-hop code subgraph in one deterministic payload (`CONTEXT-PACKING -> CONTEXT-PACKED`).

## Failure Conditions
- `[FAIL-1 -> PRE-1]` If the requested `TSK-*` does not exist, a cited artifact is missing, or a target path escapes `repoRoot`, the engine rejects the invalid path or reports unresolved references explicitly without exposing unrelated files (`CONTEXT-RESOLUTION-FAILED`).

## Non-Functional Constraints
- **Token Minimization & Determinism**: Full source file bodies and uncited specifications MUST be excluded; cache and query outputs MUST be deterministic and confined to `repoRoot`.
