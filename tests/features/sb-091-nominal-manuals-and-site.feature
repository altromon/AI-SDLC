# language: en
# Source: specs/product/sb-091-nominal-manuals-and-site.md
@SB-091-NOMINAL-MANUALS-AND-SITE @automated @regression @UC-091-OPERATIONAL-MANUALS-AND-SITE
Feature: Generate Complete v6.0.0 Operational Manuals, Align Documentation, and Regenerate GitHub Pages Dashboard
  Scenario: Generate Complete v6.0.0 Operational Manuals, Align Documentation, and Regenerate GitHub Pages Dashboard
    Given active PDaC v0.3 product and architecture specifications in specs/ and the canonical PRODUCT001-113 and AISDLC001-008 diagnostic registries
    And package manifests pinned at software version 6.0.0
    When operational manuals, Sentinel Core example manuals, package and process documentation, and GitHub Pages site assets are generated and verified
    Then manuals/man-user-aisdlc.md (MAN-USER-AISDLC) exists in English and covers 100% of active JRN-* and UC-* artifacts plus the complete catalog of PRODUCT001-113 and AISDLC001-008 codes
    And manuals/man-prod-aisdlc.md (MAN-PROD-AISDLC) exists in English and covers 100% of active CMP-* components and any active SEC-ENC-* enclaves
    And examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md and MAN-PROD-SENTINELCORE.md, all 5 README.md files, and process/09_agent_protocols.md, process/10_quality_management_and_release_gates.md, and process/11_git_branching_and_lifecycle.md reflect v6.0.0 and PDaC v0.3
    And site/index.html is updated and site/dashboard.html renders PDaC v0.3 nodes (TERM, LC, SB, CON) and the Operational Manuals tab at 100% coverage
    And all version manifests remain at 6.0.0 without bumping to 7.0.0
