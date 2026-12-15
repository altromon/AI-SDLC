---
id: TERM-065-CODE-GRAPH-CONTEXT
type: domain-term
title: Code Graph Repo-Map and Task Context Pack
status: draft
defined-in: BC-AGENT-INTERFACE
---

## Definition

An incremental local dependency graph cached at `.aisdlc/cache/code-graph.json` (keyed by per-file `mtime` and content hash) paired with an on-demand `get_task_context(taskId, depth?)` payload containing only the task's cited specification summaries and its bounded k-hop code subgraph without full source bodies.

## Distinguish From

Differs from reading full source files or bulk-reading `process/*.md` and unrelated specifications, which bloat the agent context window.

## Usage

Used by `query_code_graph` and `get_task_context` (via MCP and `aisdlc context pack`) to hydrate minimal, deterministic task context.
