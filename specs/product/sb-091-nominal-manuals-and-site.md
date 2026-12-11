---
id: SB-091-NOMINAL-MANUALS-AND-SITE
type: structured-behaviour
title: Generate Complete v6.0.0 Operational Manuals, Align Documentation, and Regenerate GitHub Pages Dashboard
status: active
illustrates:
  - UC-091-OPERATIONAL-MANUALS-AND-SITE
given:
  - active PDaC v0.3 product and architecture specifications in specs/ and the canonical PRODUCT001-113 and AISDLC001-008 diagnostic registries
  - package manifests pinned at software version 6.0.0
when: operational manuals, Sentinel Core example manuals, package and process documentation, and GitHub Pages site assets are generated and verified
then:
  - manuals/man-user-aisdlc.md (MAN-USER-AISDLC) exists in English and covers 100% of active JRN-* and UC-* artifacts plus the complete catalog of PRODUCT001-113 and AISDLC001-008 codes
  - manuals/man-prod-aisdlc.md (MAN-PROD-AISDLC) exists in English and covers 100% of active CMP-* components and any active SEC-ENC-* enclaves
  - examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md and MAN-PROD-SENTINELCORE.md, all 5 README.md files, and process/09_agent_protocols.md, process/10_quality_management_and_release_gates.md, and process/11_git_branching_and_lifecycle.md reflect v6.0.0 and PDaC v0.3
  - site/index.html is updated and site/dashboard.html renders PDaC v0.3 nodes (TERM, LC, SB, CON) and the Operational Manuals tab at 100% coverage
  - all version manifests remain at 6.0.0 without bumping to 7.0.0
---



## Intent

[COVERS: NOMINAL]
Verifies end-to-end delivery of English operational manuals (`MAN-USER-AISDLC`, `MAN-PROD-AISDLC`), Sentinel Core v6.0.0 example manuals, synchronized READMEs and process docs, and regenerated GitHub Pages (`site/index.html`, `site/dashboard.html`) while keeping software version `6.0.0`.

## Boundaries

Covers the nominal flow of `UC-091-OPERATIONAL-MANUALS-AND-SITE` across `manuals/`, `examples/sentinel-core/manuals/`, the 5 `README.md` files, `process/09..11`, and `site/`.
