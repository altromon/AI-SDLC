---
id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
type: functional-requirement
title: SDD Integration, Scaffolding, Handoff Schema, and MCP Tools Alignment with PDaC v0.3
status: active
derived-from:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
verification:
  - scenario-ref: SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC
  - scenario-ref: SB-085-FAIL-1-SDD-PROMOTION-AND-GHERKIN-GUARD
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
---


## Requirement

1. **Clean Canonical Promotion (`packages/core/src/adapters/sdd/integration.ts`)**:
   - `sdd integrate` MUST stop injecting fenced Gherkin blocks into `FR-*` files during canonical specification promotion.
   - `sdd integrate` MUST promote `LC-*`, `SB-*`, and `TERM-*` artifacts to `status: active` alongside `FR-*`, `UC-*`, `BR-*`, `QR-*`, `SEC-REQ-*`, and `PRIV-REQ-*`.
2. **SDD Scaffolding & Handoff Schema (`packages/core/src/adapters/sdd/scaffold.ts`, `schemas/sdd/handoff.schema.json`)**:
   - `schemas/sdd/handoff.schema.json` and `scaffold.ts` MUST support carrying `LC-*`, `SB-*`, `TERM-*`, and `CON-*` artifact references alongside `UC-*`, `FR-*`, `BR-*`, and `QR-*`.
   - Scaffolded change workspaces MUST preserve canonical PDaC v0.3 (`v1alpha2`) references without reintroducing legacy `D2` fields or fenced Gherkin blocks into `FR-*` specs.
3. **MCP Tool Contract Alignment (`packages/mcp/src/tools/`)**:
   - `sdd_deposit` and related lifecycle/verification MCP tools MUST accept, validate, and persist `LC-*`, `SB-*`, `TERM-*`, and `CON-*` references conforming to PDaC v0.3 (`v1alpha2`) contracts.

## Rationale

In PDaC v0.3, executable scenarios live in `SB-*` and active `LC-*` artifacts rather than inline Gherkin blocks inside `FR-*`. Updating SDD integration, scaffolding, handoff schemas, and MCP tools prevents legacy Gherkin injection and ensures every PDaC v0.3 artifact type participates in change promotion and handoffs.
