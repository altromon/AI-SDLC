---
id: CHG-091-OPERATIONAL-MANUALS-AND-SITE
type: spec-change-proposal
title: "Maintain v6.0.0 Operational Manuals, Documentation Alignment, and GitHub Pages Dashboard"
status: draft
author: "agent-system-architect"
handoff: "HOF-CHG-091-OPERATIONAL-MANUALS-AND-SITE"
pdac-scope: cited
citations:
  - id: UC-091-OPERATIONAL-MANUALS-AND-SITE
    digest: sha256:1dd94b7a59c3775bc21ddc72bd08f7c12faee352626081237b3e08b8806adcf5
    comment: Primary Use Case for CHG-091 (GitHub Issue #255, 1 UC = 1 CHG)
  - id: BR-SPEC-TRACEABILITY-INVARIANT
    digest: sha256:7edac9050433a4e89b3c0c13689cdc81d6ce16937d08ab462c271ce4612867fe
    comment: Canonical traceability invariant governing UC-091
  - id: SB-091-NOMINAL-MANUALS-AND-SITE
    digest: sha256:5b7499fc81cbc9717dbe4003ab4ed41cb05ff86e68f7aa675e922760c1411fa5
    comment: Nominal structured behaviour verifying 100% manual coverage, doc alignment, site dashboard, and 6.0.0 preservation
  - id: SB-091-FAIL-1-MANUALS-COVERAGE-GUARD
    digest: sha256:9a186b8a12d29464c1b714888e0f0b90ef8b4174f466c9ffde14ff14ab04c8c7
    comment: Failure scenario verifying detection of manual coverage gaps, missing diagnostic codes, and version drift from 6.0.0
  - id: CMP-CORE
    digest: sha256:231c580d2a929e08a8aa3fb08263b570d12d4d0cb5c3b8231aaf06d1c354d188
    comment: Core engine component owning verifyManuals, dashboard generator, and diagnostic registries
  - id: CMP-CLI
    digest: sha256:d3c762bfd60e71a512179e0fb0ea2bafc73bba84ec55377defa849f56470688e
    comment: CLI driving adapter exposing report dashboard, verify commands, and manuals workflows
  - id: CMP-MCP-SERVER
    digest: sha256:7f9c424f4ff6383fa4433c944fc0f454cca6553cb3339688c529a4c144cc5098
    comment: MCP server adapter documented across READMEs and operational manuals
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:1ccbfb95b45a9b42cf7a7050a68ba7151eb57cc9d19459f54f60ef35a98fee3a
    comment: PDaC v0.3 engine component owning PRODUCT001-113 and AISDLC001-008 diagnostic registries and TERM/LC/SB/CON graph nodes
---

# Change Proposal: CHG-091-OPERATIONAL-MANUALS-AND-SITE (GitHub Issue #255)

## 1. Motivation and Scope
With the AI-SDLC framework stabilized on **v6.0.0** and **PDaC v0.3 (`v1alpha2`)**, the repository needs complete, discoverable English operational manuals, synchronized package and process documentation, aligned Sentinel Core example manuals, and a refreshed GitHub Pages landing page and traceability dashboard so engineers, operators, and auditors have 100% live visibility across all active specifications and diagnostic codes.

`CHG-091` implements `UC-091-OPERATIONAL-MANUALS-AND-SITE` under `profile: major` (activating STRICT `verifyManuals` enforcement) with **zero software version bump** (`6.0.0` preserved):
- **Canonical English Operational Manuals (`manuals/`)**:
  - `manuals/man-user-aisdlc.md` (`MAN-USER-AISDLC`) covering 100% of active `JRN-*` and `UC-*` artifacts plus the complete diagnostic catalog (`PRODUCT001`–`PRODUCT113` and `AISDLC001`–`AISDLC008`).
  - `manuals/man-prod-aisdlc.md` (`MAN-PROD-AISDLC`) covering 100% of active `CMP-*` components and any active `SEC-ENC-*` security enclaves.
  - Updated `examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md` and `examples/sentinel-core/manuals/MAN-PROD-SENTINELCORE.md` aligned to v6.0.0 and PDaC v0.3.
- **Package & Process Documentation Alignment**:
  - Synchronize all 5 `README.md` files (root `README.md`, `packages/core/README.md`, `packages/cli/README.md`, `packages/mcp/README.md`, `process/README.md`).
  - Synchronize `process/09_agent_protocols.md`, `process/10_quality_management_and_release_gates.md`, and `process/11_git_branching_and_lifecycle.md` with v6.0.0 and PDaC v0.3 workflows.
- **GitHub Pages & Traceability Dashboard (`site/`)**:
  - Update `site/index.html` for v6.0.0 / PDaC v0.3 positioning and regenerate `site/dashboard.html` so PDaC v0.3 nodes (`TERM`, `LC`, `SB`, `CON`) and the Operational Manuals tab report **100% coverage**.
- **Executable BDD & Strict Verification**:
  - Implement Cucumber BDD step definitions and automated verification tests for `SB-091-NOMINAL-MANUALS-AND-SITE` and `SB-091-FAIL-1-MANUALS-COVERAGE-GUARD`, asserting `verifyManuals({ strict: true })` at 100% for both root and `examples/sentinel-core`, diagnostic code catalog completeness, and strict `6.0.0` version preservation.
- **Explicit Version Freeze Constraint**:
  - Friction profile is `major` to enforce strict manual coverage checks, with **NO version bump** — keep `6.0.0` across root `package.json`, `packages/*/package.json`, and `.aisdlc.json`, and do **NOT** add any `.changeset/*.md` file that would bump to `7.0.0`.

## 2. Evaluated External Dependencies (`license-policy.yaml`)
- **Zero new external dependencies**. All manuals, documentation, site regeneration, and BDD verification tests rely exclusively on existing workspace packages and Node.js built-ins.
