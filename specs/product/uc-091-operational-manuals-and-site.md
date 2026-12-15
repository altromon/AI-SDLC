---
id: UC-091-OPERATIONAL-MANUALS-AND-SITE
type: use-case
title: Maintain v6.0.0 Operational Manuals, Documentation Alignment, and GitHub Pages Dashboard
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
---



# UC-091-OPERATIONAL-MANUALS-AND-SITE: Maintain v6.0.0 Operational Manuals, Documentation Alignment, and GitHub Pages Dashboard

## Summary
As an ACT-HUMAN-ENGINEER
I want the AI-SDLC repository to publish complete English operational manuals (`manuals/man-user-aisdlc.md` and `manuals/man-prod-aisdlc.md`), v6.0.0/PDaC v0.3-aligned Sentinel Core example manuals, synchronized package and process documentation (`README.md` files and `process/09_agent_protocols.md`, `process/10_quality_management_and_release_gates.md`, `process/11_git_branching_and_lifecycle.md`), and an updated GitHub Pages landing page and traceability dashboard (`site/index.html`, `site/dashboard.html`) while preserving software version `6.0.0`
To give engineers, operators, and auditors 100% traceable, discoverable v6.0.0 documentation and live dashboard visibility across all active `JRN-*`, `UC-*`, `CMP-*`, `SEC-ENC-*`, `TERM-*`, `LC-*`, `SB-*`, `CON-*`, and diagnostic codes (`PRODUCT001`-`113`, `AISDLC001`-`008`).

## Preconditions
- `[PRE-1]` The repository contains active PDaC v0.3 product (`JRN-*`, `UC-*`, `TERM-*`, `LC-*`, `SB-*`, `CON-*`) and architecture (`CMP-*`, `SEC-ENC-*` if any) specifications and the canonical diagnostic code registry (`PRODUCT001`-`113`, `AISDLC001`-`008`).
- `[PRE-2]` All package manifests remain pinned at software version `6.0.0` with no unintended major version bump to `7.0.0`.

## Main Flow
1. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` authors `manuals/man-user-aisdlc.md` (`MAN-USER-AISDLC`) in English covering 100% of active `JRN-*` and `UC-*` artifacts plus the complete catalog of `PRODUCT001`-`113` and `AISDLC001`-`008` error/warning codes, and authors `manuals/man-prod-aisdlc.md` (`MAN-PROD-AISDLC`) in English covering 100% of active `CMP-*` (and `SEC-ENC-*` if any), ensuring discovery by `verifyManuals` and the Dashboard.
2. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` updates `examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md` and `examples/sentinel-core/manuals/MAN-PROD-SENTINELCORE.md` for v6.0.0 and PDaC v0.3 alignment.
3. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` updates the 5 `README.md` files (root `README.md`, `packages/core/README.md`, `packages/cli/README.md`, `packages/mcp/README.md`, `process/README.md`) and process guides (`process/09_agent_protocols.md`, `process/10_quality_management_and_release_gates.md`, `process/11_git_branching_and_lifecycle.md`) to reflect v6.0.0 and PDaC v0.3 workflows.
4. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` updates GitHub Pages (`site/index.html`) and regenerates `site/dashboard.html` so PDaC v0.3 nodes (`TERM`, `LC`, `SB`, `CON`) and the Operational Manuals tab report 100% coverage.
5. `ACT-TECH-LEAD` verifies that `verifyManuals`, schema validation, and dashboard generation pass while all version manifests remain at `6.0.0`.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` One or more active `JRN-*`, `UC-*`, `CMP-*`, `SEC-ENC-*`, or diagnostic codes (`PRODUCT001`-`113`, `AISDLC001`-`008`) are omitted from `manuals/man-user-aisdlc.md` or `manuals/man-prod-aisdlc.md`, or manuals are placed outside the discoverable `manuals/` path, or package manifests drift from `6.0.0` (`PRE-2`), causing verification to report incomplete manual coverage or version drift.

## Non-Functional Constraints
- **Language & Discoverability**: Canonical operational manuals MUST be written in English under `manuals/` (`manuals/man-user-aisdlc.md` and `manuals/man-prod-aisdlc.md`) so `verifyManuals` and `site/dashboard.html` discover them automatically.
- **Complete Coverage**: `MAN-USER-AISDLC` MUST reach 100% coverage of active `JRN-*`, `UC-*`, and diagnostic codes (`PRODUCT001`-`113`, `AISDLC001`-`008`); `MAN-PROD-AISDLC` MUST reach 100% coverage of active `CMP-*` (and `SEC-ENC-*` if present).
- **Version Stability**: Software version manifests MUST remain at `6.0.0` throughout this documentation, manuals, and site alignment increment.
