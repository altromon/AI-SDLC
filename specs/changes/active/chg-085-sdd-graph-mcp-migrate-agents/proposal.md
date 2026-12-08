---
id: CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
type: spec-change-proposal
title: PDaC v0.3 Integration Across SDD, Graph, Inspector, Traceability, MCP, v5.0.0 Migration, and Agent/Skill Ecosystem
status: draft
version: 1.0.0
schema-version: '1.0'
date: 2026-12-08
author: agent-system-architect
handoff: HOF-CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
pdac-scope: cited
citations:
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
    digest: sha256:c932e46c54024d98b5200cc4dd4cdb391f984cf0185b95b8c209651da9031df8
  - id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
    digest: sha256:1639254e55bb6f228853a81042bee7e4935b480ee2f3c3a73b4effe70f761a93
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:7477bd4e2a91a43ab1047553c3617a22a0889a2ca732ad4962751dfebdce04d6
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:f13356f78f861c42dae51b6a8cbe752de021a92fbb4aeb9cd1876a64f520ab87
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:0531a5cddfd30d018bdb46e9876015e2d1a5cdf50f1f7e11b4b79f04cbc3f182
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:787b69936f58589fd67dd8bc78adfa64d1d680733ce9d0b9c043677fe4f41618
  - id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
    digest: sha256:f76f82027c2e2476e3743583e9881724bbc0a93d5e72203355415770ca4bf9e8
  - id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
    digest: sha256:f4e663bd985b965ed1bf061c1564440fc8674839b6a273c0443e003d4436281e
  - id: PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
    digest: sha256:9808f2e89e52f8a71f7f1089f2270ea9bb1eebc8e678621e5bb83b4108201a4f
  - id: ADR-085-01-SDD-GRAPH-MCP-MIGRATE-V5-AND-AGENTS-SYNC
    digest: sha256:5836e30391a7c3ad52d1e2f365ff39082bf3dc792343a5cb542fd4076aef04d6
---


# Change Proposal: CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS

## 1. Motivation and Bounded Scope (`1 UC-* = 1 CHG-*`)
`CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS` (`profile: major`, GitHub Issue `#252`) delivers `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS` to complete PDaC v0.3 (`v1alpha2`) integration across all four remaining transversal subsystems (`CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`, `CMP-MCP-SERVER`) without bumping `package.json` or `.aisdlc.json` versions:

1. **SDD Integration, Scaffolding, Handoff Schema & MCP (`FR-085-01`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)**:
   - Stop injecting fenced ```gherkin blocks into `FR-*` files during `sdd integrate`, promote `LC-*`, `SB-*`, `TERM-*`, `CON-*`, and `BR-*` alongside `FR-*`/`UC-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*`, extend `schemas/sdd/handoff.schema.json` and `scaffold.ts` to carry `LC-*`/`SB-*`/`TERM-*`/`CON-*` without legacy `D2` fields, and align `sdd_deposit` and related MCP tools with canonical ID validation and `repoRoot`-relative POSIX responses.
2. **PDaC v0.3 Artifact Graph, Inspector, Traceability, Task Context Packer & Bilingual Export (`FR-085-02`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)**:
   - Remove `'term'` from `NON_GRAPH_TYPES` and `TERM` from `classifyArtifactLayerAndType` exclusions in `dashboard-graph.ts`, emit typed Cytoscape nodes/edges for `TERM-*`, `LC-*`, `SB-*`, and `CON-*` with safe YAML parsing and XSS-safe HTML/JSON serialization, extend `inspector/index.ts`, `traceability.ts`, and `task-context-packer.ts` across all PDaC v0.3 directories and links, and upgrade `scripts/export-active-requirements.ts` for homogeneous `en`/`es` PDaC v0.3 headings and relative POSIX links.
3. **Safe `aisdlc migrate` v5.0.0 Engine & Test Fixtures (`FR-085-03`, `SEC-REQ-085-01`, `PRIV-REQ-085-01`)**:
   - Implement `LC-085-PDAC-V5-MIGRATION-LIFECYCLE` (`LEGACY-V4 -> BACKED-UP -> MIGRATED-V5 | MIGRATION-FAILED`) with confined `.backup/` snapshots (`TERM-085-V5-MIGRATION-BACKUP`), `lstatSync`/`realpathSync` symlink & `.git/` rejection, collision-checked two-step lowercase filename renaming (`PRODUCT101`), legacy `D2` field stripping, closed `v1alpha2` schema normalization across `FR-*`/`QR-*`/`CON-*`/`SEC-REQ-*`/`PRIV-REQ-*`, relative POSIX path reporting, and aligned `packages/*/tests/` fixtures.
4. **All 10 Agents, 8 Skills, IDE Rules, Post-Edit Guard & Zero-Drift Sync (`FR-085-04`, `SEC-REQ-085-02`, `PRIV-REQ-085-01`)**:
   - Align all 10 templates in `agent-templates.ts`, all 8 skills in `skill-references.ts`, `.agent/rules/`, `AGENTS.md`, and `CLAUDE.md` with `UC -> TERM -> LC -> SB`, `aisdlc pdac recite`, and `verification-evidence.json`, harden `scripts/guard-post-edit.cjs` with `process.cwd()` confinement and `SB-*`/`LC-*` detection, and run `aisdlc sync` so `aisdlc verify skills` and `agent-native-configs-drift.spec.ts` pass green.

## 2. Evaluated External Dependencies (`license-policy.yaml`)
- **Zero new runtime or development third-party dependencies are introduced**.
- Implementation reuses existing permissive dependencies (`ajv` MIT, `js-yaml` MIT, `zod` MIT, `picocolors` ISC, `vitest` MIT) and Node.js standard library modules (`node:crypto`, `node:fs`, `node:path`, `node:child_process`), 100% compliant with `license-policy.yaml`.
- **Release Versioning Note**: Per explicit scope constraints for this PR, **no version bump** is applied to `package.json` or `.aisdlc.json`.
