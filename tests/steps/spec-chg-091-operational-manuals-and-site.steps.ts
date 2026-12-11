// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/spec-chg-091-operational-manuals-and-site.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "active PDaC v0.3 product and architecture specifications in specs/ and the canonical PRODUCT001-113 and AISDLC001-008 diagnostic registries"],
  ['given', "package manifests pinned at software version 6.0.0"],
  ['when', "operational manuals, Sentinel Core example manuals, package and process documentation, and GitHub Pages site assets are generated and verified"],
  ['then', "manuals/man-user-aisdlc.md (MAN-USER-AISDLC) exists in English and covers 100% of active JRN-* and UC-* artifacts plus the complete catalog of PRODUCT001-113 and AISDLC001-008 codes"],
  ['given', "manuals/man-prod-aisdlc.md (MAN-PROD-AISDLC) exists in English and covers 100% of active CMP-* components and any active SEC-ENC-* enclaves"],
  ['given', "examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md and MAN-PROD-SENTINELCORE.md, all 5 README.md files, and process/09_agent_protocols.md, process/10_quality_management_and_release_gates.md, and process/11_git_branching_and_lifecycle.md reflect v6.0.0 and PDaC v0.3"],
  ['given', "site/index.html is updated and site/dashboard.html renders PDaC v0.3 nodes (TERM, LC, SB, CON) and the Operational Manuals tab at 100% coverage"],
  ['given', "all version manifests remain at 6.0.0 without bumping to 7.0.0"],
  ['given', "an operational manuals directory missing manuals/man-user-aisdlc.md or manuals/man-prod-aisdlc.md, omitting an active JRN-*, UC-*, CMP-*, or PRODUCT/AISDLC diagnostic code, or a manifest bumped beyond 6.0.0"],
  ['when', "manual coverage verification and release-version checks execute against the repository"],
  ['then', "verifyManuals reports missing or uncovered JRN-*, UC-*, or CMP-* identifiers and fails 100% Operational Manuals coverage"],
  ['given', "the dashboard Operational Manuals tab reflects the coverage gap rather than reporting 100%"],
  ['given', "version consistency verification flags any manifest drift away from 6.0.0"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
