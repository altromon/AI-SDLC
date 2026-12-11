---
id: SPEC-CHG-091-OPERATIONAL-MANUALS-AND-SITE
type: delivery-spec
change-id: CHG-091-OPERATIONAL-MANUALS-AND-SITE
profile: major
title: "Delivery Specification: v6.0.0 Operational Manuals, Documentation Alignment, and GitHub Pages Dashboard"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-091-OPERATIONAL-MANUALS-AND-SITE"
status: draft
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-091-OPERATIONAL-MANUALS-AND-SITE"
  - "@automated"
citations:
  - id: UC-091-OPERATIONAL-MANUALS-AND-SITE
    digest: sha256:1dd94b7a59c3775bc21ddc72bd08f7c12faee352626081237b3e08b8806adcf5
  - id: BR-SPEC-TRACEABILITY-INVARIANT
    digest: sha256:7edac9050433a4e89b3c0c13689cdc81d6ce16937d08ab462c271ce4612867fe
  - id: SB-091-NOMINAL-MANUALS-AND-SITE
    digest: sha256:5b7499fc81cbc9717dbe4003ab4ed41cb05ff86e68f7aa675e922760c1411fa5
  - id: SB-091-FAIL-1-MANUALS-COVERAGE-GUARD
    digest: sha256:9a186b8a12d29464c1b714888e0f0b90ef8b4174f466c9ffde14ff14ab04c8c7
---

# Delivery Specification: CHG-091-OPERATIONAL-MANUALS-AND-SITE

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-091-OPERATIONAL-MANUALS-AND-SITE @functional @automated
Feature: v6.0.0 Operational Manuals, Documentation Alignment, and GitHub Pages Dashboard
  As an AI-SDLC human engineer or technical lead
  I want canonical English operational manuals, synchronized v6.0.0 documentation, and a regenerated GitHub Pages dashboard while preserving version 6.0.0
  So that every active JRN-*, UC-*, CMP-*, SEC-ENC-*, PDaC v0.3 node, and diagnostic code is 100% traceable and discoverable

  @nominal @SB-091-NOMINAL-MANUALS-AND-SITE
  Scenario: Deliver 100% covered English operational manuals, v6.0.0 documentation, and updated GitHub Pages dashboard
    Given active PDaC v0.3 product and architecture specifications in specs/ and the canonical PRODUCT001-113 and AISDLC001-008 diagnostic registries
    And package manifests pinned at software version 6.0.0
    When operational manuals, Sentinel Core example manuals, package and process documentation, and GitHub Pages site assets are generated and verified
    Then manuals/man-user-aisdlc.md (MAN-USER-AISDLC) exists in English and covers 100% of active JRN-* and UC-* artifacts plus the complete catalog of PRODUCT001-113 and AISDLC001-008 codes
    And manuals/man-prod-aisdlc.md (MAN-PROD-AISDLC) exists in English and covers 100% of active CMP-* components and any active SEC-ENC-* enclaves
    And examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md and MAN-PROD-SENTINELCORE.md, all 5 README.md files, and process/09_agent_protocols.md, process/10_quality_management_and_release_gates.md, and process/11_git_branching_and_lifecycle.md reflect v6.0.0 and PDaC v0.3
    And site/index.html is updated and site/dashboard.html renders PDaC v0.3 nodes (TERM, LC, SB, CON) and the Operational Manuals tab at 100% coverage
    And all version manifests remain at 6.0.0 without bumping to 7.0.0

  @invalid @SB-091-FAIL-1-MANUALS-COVERAGE-GUARD
  Scenario: Detect incomplete manual coverage, missing diagnostic codes, or unintended version drift beyond 6.0.0
    Given an operational manuals directory missing manuals/man-user-aisdlc.md or manuals/man-prod-aisdlc.md, omitting an active JRN-*, UC-*, CMP-*, or PRODUCT/AISDLC diagnostic code, or a manifest bumped beyond 6.0.0
    When manual coverage verification and release-version checks execute against the repository
    Then verifyManuals reports missing or uncovered JRN-*, UC-*, or CMP-* identifiers and fails 100% Operational Manuals coverage
    And the dashboard Operational Manuals tab reflects the coverage gap rather than reporting 100%
    And version consistency verification flags any manifest drift away from 6.0.0
```
