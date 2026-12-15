---
id: SB-085-FAIL-1-SDD-PROMOTION-AND-GHERKIN-GUARD
type: structured-behaviour
title: Reject SDD Integration Gherkin Injection into FR-* or Dropped PDaC v0.3 Handoff References
status: active
illustrates:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
given:
  - an active SDD change referencing LC-*, SB-*, TERM-*, CON-*, and FR-* artifacts
when: sdd integrate, sdd scaffold, or MCP sdd_deposit processes the change artifacts
then:
  - no fenced gherkin block is injected into any FR-* file during promotion
  - any missing LC-*, SB-*, TERM-*, or CON-* handoff reference or promotion omission fails SDD/MCP contract validation with a non-zero exit status
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---


## Intent

[COVERS: FAIL-1]
Verifies that SDD integration never injects fenced Gherkin blocks into `FR-*` files and that omitting `LC-*`, `SB-*`, `TERM-*`, or `CON-*` in SDD promotion, scaffolding, handoff schema, or MCP `sdd_deposit` is rejected deterministically.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS` and `FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2`.
