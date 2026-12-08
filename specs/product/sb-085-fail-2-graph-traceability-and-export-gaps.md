---
id: SB-085-FAIL-2-GRAPH-TRACEABILITY-AND-EXPORT-GAPS
type: structured-behaviour
title: Detect Missing TERM, LC, SB, or CON Nodes/Edges or Bilingual Export Regressions
status: active
illustrates:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
given:
  - a workspace containing active TERM-*, LC-*, SB-*, and CON-* artifacts with homogeneous en or es headings
when: aisdlc report dashboard, aisdlc inspect, aisdlc verify traceability, aisdlc context pack, or scripts/export-active-requirements.ts runs with an unindexed artifact or broken relation
then:
  - traceability and graph checks report the missing or unlinked TERM-*, LC-*, SB-*, or CON-* node/edge and exit non-zero
  - bilingual active requirements export handles both en and es section headings without dropping normative requirement text
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---


## Intent

[COVERS: FAIL-2]
Verifies that missing `TERM-*`, `LC-*`, `SB-*`, or `CON-*` graph nodes/edges, unresolved traceability references, or `en`/`es` heading extraction failures are detected deterministically.

## Boundaries

Covers `[FAIL-2 -> PRE-2]` on `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS` and `FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT`.
