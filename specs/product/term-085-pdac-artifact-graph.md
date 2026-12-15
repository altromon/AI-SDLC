---
id: TERM-085-PDAC-ARTIFACT-GRAPH
type: domain-term
title: PDaC v0.3 Artifact Graph
status: active
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

The unified traceability and visualization graph spanning all canonical PDaC v0.3 (`v1alpha2`) product artifacts — including `UC-*`, `TERM-*`, `LC-*`, `SB-*`, `BR-*`, `FR-*`, `QR-*`, `CON-*`, `SEC-REQ-*`, and `PRIV-REQ-*` — along with their directed semantic edges (`uses-terms`, `subject`, `illustrates`, `covers-transition`, `derived-from`, `governed-by`, `verification[].scenario-ref`) consumed by `dashboard-graph.ts`, `inspector/index.ts`, `verifiers/traceability.ts`, and `code-graph/task-context-packer.ts`.

## Distinguish From

Differs from legacy pre-v5 graphs that excluded `TERM-*` via `NON_GRAPH_TYPES`, ignored `LC-*`/`SB-*`/`CON-*` nodes, or relied on fenced ```gherkin blocks inside `FR-*` files for requirement-to-test traceability.

## Usage

Constructed and queried by `aisdlc report dashboard`, `aisdlc inspect`, `aisdlc verify traceability`, `aisdlc context pack`, and MCP tools (`sdd_deposit`, `inspect_element`, `get_task_context`).
