---
id: ADR-081-YAML-FRONTMATTER-CITATIONS
type: architecture-decision-record
title: Unify PDaC Upstream Citations into YAML Frontmatter and Deprecate Prose Blockquotes
status: accepted
decision-date: "2026-11-28"
version: 1.0.0
schema-version: '1.0'
deciders:
  - agent-system-architect
affects-components:
  - CMP-081-UNIFY-YAML-FRONTMATTER-CITATIONS
citations:
  - id: UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS
    digest: sha256:9941e79b269875f7401c1d52a4e1c88a45e18d8a6ded5fab36e6da667f09b0b6
  - id: FR-081-UNIFY-YAML-FRONTMATTER-CITATIONS-001
    digest: sha256:4bf9281b79458d680ecf1b01e555fcd013de29160b930c8e3cfec188618c9970
verification:
  - id: ARCH-VER-ADR-081-01
    kind: contract-test
    rule: "PDaC upstream citations are parsed and validated exclusively from YAML frontmatter citations[] arrays."
    verified-by-tests:
      - packages/core/tests/yaml-frontmatter-citations.spec.ts
---

# ADR-081: Unify PDaC Upstream Citations into YAML Frontmatter and Deprecate Prose Blockquotes

## Context
Previously, AI-SDLC specifications used two different mechanisms for upstream cryptographic citations:
1. YAML frontmatter `citations:` arrays (used in SDD `proposal.md`, `design.md`, `handoff.yaml`).
2. Markdown prose blockquotes `> **Upstream Citation**:` (used in `FR-*` and `CMP-*` templates and specs).

Maintaining dual prose/YAML parsing in `packages/core/src/verifiers/pdac-graph.ts` added regex complexity, risked false positives in code blocks, and bypassed JSON Schema governance for `citations`.

## Decision
1. **Single Canonical Format**: All PDaC upstream citations MUST be declared in YAML frontmatter `citations:` as an array of `{ id, digest, comment? }` objects.
2. **Schema Governance**: `schemas/` (`requirement.schema.json`, `component.schema.json`, etc.) MUST explicitly define and validate `citations`.
3. **Prose Deprecation**: `> **Upstream Citation**:` prose blockquotes are deprecated, removed from `templates/` and existing `specs/`, and no longer parsed or synchronized by `pdac-graph.ts`.

## Consequences
- **Positive**: Single source of truth, strict JSON Schema validation, simpler and more reliable `pdac-graph.ts` implementation.
- **Negative / Migration**: Existing `specs/product/` and `specs/architecture/` files with `> **Upstream Citation**:` require a one-time migration to YAML frontmatter `citations:`.
