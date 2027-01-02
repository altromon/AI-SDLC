# AI-SDLC v7.1.0: Process & Governance Framework

This directory hosts the deterministic governance, verification gates (16 Quality Gates including Gate 15 Architecture Verification & Component Boundaries and Gate 16 Polyglot AST Anti-Vacuous Test Quality), operational manuals (`manuals/`), and lifecycle protocols for AI-assisted software development under **PDaC v0.3 (`v1alpha2`)**.

## Core Protocols & Lifecycle
- **Phase 0 (Product Definition — PDaC v0.3)**: `specs/product/` (`ARCH-INTRO-*`, Actors `ACT-*`, Journeys `JRN-*`, Use Cases `UC-*`, Domain Terms `TERM-*`, Lifecycles `LC-*`, Structured Behaviours `SB-*`, Constraints `CON-*`, Rules `BR-*`, Requirements `FR-*`/`QR-*`).
- **Phase 1 (System Architecture — 13 Closed arc42 Schemas)**: `templates/architecture/` (arc42 + NAF v4, `CMP-*` with executable `architecture-boundaries`, Decisions `ADR-*`, mandatory `verification[]` on all 13 schemas).
- **Phase 2 (Cybersecurity Triad)**: `templates/security/` (Threat Actors `ACT-THREAT-*`, Abuse Cases `ABUSE-*`, Security Reqs `SEC-REQ-*`).
- **Phase 2b (Privacy-by-Design as Code)**: `templates/privacy/` (Data Assets `DATA-ASSET-*`, ROPA `PRIV-ROPA-*`, Privacy Reqs `PRIV-REQ-*`).
- **Phase 3 (Spec-Driven Delivery - SDD)**: `specs/changes/active/<change-id>/` (`proposal.md`, `spec.md`, `design.md`, `tasks.md`, `handoff.yaml`), synchronized via `npx aisdlc pr sync`.
- **Phase 4 (Continuous Quality Gates & Operational Manuals)**:
  - Quality Gate: `npx aisdlc verify quality` (CC $\le 10$, MI $\ge 50$, LOC $\le 40$)
  - Mutation Gate (Gate 14, `AISDLC007`): `npx aisdlc verify mutation`
  - Architecture Verification Gate (Gate 15): `npx aisdlc verify architecture` (13 closed arc42 schemas, `verification[]`, anchored `B6-R2` evidence, and fresh-disk `code-graph` `CMP-*` boundaries)
  - Anti-Vacuous Test Quality Gate (Gate 16): `npx aisdlc verify test-quality` (polyglot AST/structural anti-vacuous test verifier across TS/JS, Python, Go, Rust, C#, and Java)
  - BDD Testing: `npx aisdlc verify testing` & `npx aisdlc verify gherkin`
  - PDaC v0.3 Recitation: `npx aisdlc pdac recite` (emits `reports/verification-evidence.json`)
  - Operational Manuals: `npx aisdlc report dashboard` / `verifyManuals({ strict: true })` from `@aisdlc/core` (`MAN-USER-AISDLC` & `MAN-PROD-AISDLC` in `manuals/`)
  - Traceability: `npx aisdlc verify traceability`
  - Licenses: `npx aisdlc verify licenses`
  - Privacy & Data Protection: `npx aisdlc verify privacy`
  - Schemas: `npx aisdlc verify schemas`
  - Release Gates: `npx aisdlc check` / `npx aisdlc verify all` (16 Quality Gates)
