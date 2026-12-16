---
description: Directives for SDD specifications editing, ProductShape artifacts, PDaC citations, Cybersecurity, and Privacy
trigger: model_decision
---

# Specifications, ProductShape & PDaC Directives

Canonical Reference: [`process/09_agent_protocols.md`](process/09_agent_protocols.md).

1. **Identifier Taxonomy & Closed `v1alpha2` Schemas**: Every artifact in `specs/` must satisfy its JSON Schema in `schemas/` (`ARCH-INTRO-*`, `ACT-*`, `JRN-*`, `UC-*`, `TERM-*`, `LC-*`, `SB-*`, `BR-*`, `CON-*`, `FR-*`, `QR-*`, `ACT-THREAT-*`, `ABUSE-*`, `SEC-REQ-*`, `DATA-ASSET-*`, `PRIV-ROPA-*`, `PRIV-REQ-*`, `CMP-*`, `ADR-*`) using lowercase `PRODUCT101` filenames.
2. **Initial Status**: All newly drafted specifications MUST start with `status: draft`.
3. **Single Canonical Link Direction (`UC -> TERM -> LC -> SB`)**: Cite upstream artifacts in one direction only (`derived-from: [UC-*]`, `primary-actor: ACT-*`, `uses-terms: [TERM-*]`, `illustrates: [FR-*]`, `satisfies-requirements: [FR-*]`) with Unix LF-normalized SHA-256 digests.
4. **Gherkin Acceptance Criteria**: Express executable acceptance scenarios in `SB-*` (`structured-behaviour`) and `LC-*` (`domain-lifecycle`) artifacts (never embed fenced ```gherkin blocks inside `FR-*`), and run `npx aisdlc pdac recite` + `npx aisdlc gherkin extract`. `SEC-REQ-*` uses `@security @mitigation`; `PRIV-REQ-*` uses `@privacy @gdpr`.
5. **Lean SDD & Patch Sizing**: Keep `design.md` contract-only (forbid full implementation code blocks) and cite upstream IDs instead of duplicating prose. Use the `patch` profile for isolated fixes touching <= 2 files outside protected paths.
6. **Validation**: Run `pnpm run verify:schemas`, `pnpm run verify:duplicates`, `pnpm run verify:pdac`, `npx aisdlc pdac recite`, and `pnpm run verify:privacy` before delivering drafts.
