---
id: TSK-PLAN-CHG-091-OPERATIONAL-MANUALS-AND-SITE
type: task-plan
change-id: CHG-091-OPERATIONAL-MANUALS-AND-SITE
title: 'Verifiable Task Breakdown: v6.0.0 Operational Manuals, Documentation Alignment, and GitHub Pages Dashboard'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 3
  human-review-plan-count: 1
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-091-01
    title: "Author English operational manuals (manuals/man-user-aisdlc.md with 100% JRN/UC + all 58 canonical diagnostic codes: 50 active PRODUCT* across PRODUCT001-113 with reserved gaps noted & 8 AISDLC001-008; manuals/man-prod-aisdlc.md with 100% CMP & SEC-ENC) and align examples/sentinel-core/manuals/ for v6.0.0 / PDaC v0.3"
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: HUMAN_REVIEW_PLAN
    verification:
      method: command-verification
      command-or-criteria: node packages/cli/dist/index.js verify schemas && pnpm test -- manuals
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-083-PDAC-V03-ENGINE
      - CMP-CLI
      - CMP-MCP-SERVER
    implements-contracts:
      - ManualsVerificationContract.scanManualsInWorkspace
      - ManualsVerificationContract.verifyManuals
    satisfies-requirements:
      - UC-091-OPERATIONAL-MANUALS-AND-SITE
      - BR-SPEC-TRACEABILITY-INVARIANT
  - id: TSK-091-02
    title: Synchronize all 5 README.md files (root, packages/core, packages/cli, packages/mcp, process/) and process/09_agent_protocols.md, process/10_quality_management_and_release_gates.md, and process/11_git_branching_and_lifecycle.md with v6.0.0 and PDaC v0.3 while preserving version 6.0.0
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: file-inspection
      command-or-criteria: node packages/cli/dist/index.js verify governance && node packages/cli/dist/index.js verify friction chg-091-operational-manuals-and-site
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
      - CMP-MCP-SERVER
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - UC-091-OPERATIONAL-MANUALS-AND-SITE
  - id: TSK-091-03
    title: Update GitHub Pages site/index.html for v6.0.0 / PDaC v0.3 and regenerate site/dashboard.html with TERM, LC, SB, CON nodes and 100% Operational Manuals tab coverage
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: command-verification
      command-or-criteria: node packages/cli/dist/index.js report dashboard -o site/dashboard.html
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - DashboardReporterContract.generateDashboardReport
      - DashboardReporterContract.renderDashboardHtml
      - ManualsVerificationContract.verifyManuals
    satisfies-requirements:
      - UC-091-OPERATIONAL-MANUALS-AND-SITE
  - id: TSK-091-04
    title: Implement executable BDD step definitions (sb-091-nominal, sb-091-fail-1, and spec-chg-091-operational-manuals-and-site.steps.ts) and verification tests asserting strict 100% manuals coverage (root & sentinel-core), all 58 canonical diagnostic codes, and 6.0.0 version freeze
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    verification:
      method: cucumber-bdd
      command-or-criteria: pnpm test && pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck
    assigned-to: agent-developer
    status: COMPLETED
    implements-components:
      - CMP-CORE
      - CMP-CLI
      - CMP-MCP-SERVER
      - CMP-083-PDAC-V03-ENGINE
    implements-contracts:
      - ManualsVerificationContract.scanManualsInWorkspace
      - ManualsVerificationContract.verifyManuals
      - DashboardReporterContract.generateDashboardReport
      - DashboardReporterContract.renderDashboardHtml
    satisfies-requirements:
      - UC-091-OPERATIONAL-MANUALS-AND-SITE
      - BR-SPEC-TRACEABILITY-INVARIANT
supersedes: null
superseded-by: null
---

# Verifiable Task Breakdown: CHG-091-OPERATIONAL-MANUALS-AND-SITE

> **Version Freeze Constraint**: Do **NOT** bump version numbers in root `package.json`, `packages/*/package.json`, or `.aisdlc.json` (`6.0.0` preserved), and do **NOT** add any `.changeset/*.md` file that would bump to `7.0.0`.

## 1. Human Autonomy and Governance Classification Matrix

| Autonomy Mode | Badge | Activation Criterion | Agent & Human Behavior |
| :--- | :---: | :--- | :--- |
| **`AUTONOMOUS`** | 🟢 | Bounded documentation synchronization, GitHub Pages dashboard regeneration, and executable BDD verification governed by approved specs (`3` tasks). | Autonomous execution with full unit, BDD, and Quality Gate verification. |
| **`HUMAN_REVIEW_PLAN`** | 🟡 | Canonical English operational manuals authoring under `profile: major` strict coverage enforcement (`1` task). | Requires Human Gate 1 plan approval prior to implementation. |
| **`AMBIGUOUS`** | 🟠 | Unresolved product or architectural ambiguity (`0` tasks in `CHG-091`). | Blocked until upstream clarification. |
| **`HIGH_RISK_MANUAL`** | 🔴 | Destructive production infrastructure or irreversible key operations (`0` tasks). | Direct human execution only. |

---

## 2. Detailed Task Plan and Verification Criteria

### TSK-091-01: English Operational Manuals & Sentinel Core Manuals Alignment
- **ID**: `TSK-091-01`
- **Autonomy Mode**: `HUMAN_REVIEW_PLAN` 🟡
- **Components**: `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, `CMP-CLI`, `CMP-MCP-SERVER`
- **Requirements**: `UC-091-OPERATIONAL-MANUALS-AND-SITE`, `BR-SPEC-TRACEABILITY-INVARIANT`
- **Scope**:
  - Author `manuals/man-user-aisdlc.md` (`id: MAN-USER-AISDLC`, `type: user-manual`) in English covering 100% of active `JRN-*` and `UC-*` artifacts plus all **58 canonical implemented diagnostic codes** cross-checked against `packages/core/src/`: the **50** active `PRODUCT*` codes spanning `PRODUCT001`–`PRODUCT113` (explicitly noting reserved/unassigned numeric gaps) plus all **8** `AISDLC001`–`AISDLC008` codes.
  - Author `manuals/man-prod-aisdlc.md` (`id: MAN-PROD-AISDLC`, `type: production-manual`) in English covering 100% of active `CMP-*` components and any active `SEC-ENC-*` enclaves.
  - Update `examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md` and `examples/sentinel-core/manuals/MAN-PROD-SENTINELCORE.md` for v6.0.0 and PDaC v0.3 alignment.
- **Verification**: `node packages/cli/dist/index.js verify schemas && pnpm test -- manuals`

### TSK-091-02: Synchronize 5 READMEs and Process Guides (`process/09..11`)
- **ID**: `TSK-091-02`
- **Autonomy Mode**: `AUTONOMOUS` 🟢
- **Components**: `CMP-CORE`, `CMP-CLI`, `CMP-MCP-SERVER`, `CMP-083-PDAC-V03-ENGINE`
- **Requirements**: `UC-091-OPERATIONAL-MANUALS-AND-SITE`
- **Scope**:
  - Synchronize root `README.md`, `packages/core/README.md`, `packages/cli/README.md`, `packages/mcp/README.md`, and `process/README.md` with v6.0.0 and PDaC v0.3 (`UC -> TERM -> LC -> SB`, `v1alpha2`, `aisdlc pr sync`, operational manuals).
  - Synchronize `process/09_agent_protocols.md`, `process/10_quality_management_and_release_gates.md`, and `process/11_git_branching_and_lifecycle.md` with v6.0.0 and PDaC v0.3 workflows.
  - Confirm all package manifests remain pinned at `6.0.0`.
- **Verification**: `node packages/cli/dist/index.js verify governance && node packages/cli/dist/index.js verify friction chg-091-operational-manuals-and-site`

### TSK-091-03: Update GitHub Pages (`site/index.html`) & Regenerate `site/dashboard.html`
- **ID**: `TSK-091-03`
- **Autonomy Mode**: `AUTONOMOUS` 🟢
- **Components**: `CMP-CORE`, `CMP-CLI`, `CMP-083-PDAC-V03-ENGINE`
- **Requirements**: `UC-091-OPERATIONAL-MANUALS-AND-SITE`
- **Scope**:
  - Update `site/index.html` for v6.0.0 / PDaC v0.3 features, operational manuals, and dashboard navigation.
  - Regenerate `site/dashboard.html` so PDaC v0.3 nodes (`TERM`, `LC`, `SB`, `CON`) and the Operational Manuals tab report 100% coverage.
- **Verification**: `node packages/cli/dist/index.js report dashboard -o site/dashboard.html`

### TSK-091-04: Executable BDD Steps & Verification Tests for `CHG-091`
- **ID**: `TSK-091-04`
- **Autonomy Mode**: `AUTONOMOUS` 🟢
- **Components**: `CMP-CORE`, `CMP-CLI`, `CMP-MCP-SERVER`, `CMP-083-PDAC-V03-ENGINE`
- **Requirements**: `UC-091-OPERATIONAL-MANUALS-AND-SITE`, `BR-SPEC-TRACEABILITY-INVARIANT`
- **Scope**:
  - Implement executable Cucumber BDD step definitions across all three `CHG-091` step files (`tests/steps/sb-091-nominal-manuals-and-site.steps.ts`, `tests/steps/sb-091-fail-1-manuals-coverage-guard.steps.ts`, and `tests/steps/spec-chg-091-operational-manuals-and-site.steps.ts` for full `AISDLC005` compliance) plus automated verification tests asserting `verifyManuals({ strict: true })` at 100% for both root and `examples/sentinel-core`, complete coverage of all 58 canonical diagnostic codes (50 active `PRODUCT*` across `PRODUCT001`–`113` with reserved gaps noted + 8 `AISDLC001`–`008`) cross-checked against `packages/core/src/`, dashboard Operational Manuals coverage, and `6.0.0` version preservation across all package manifests and `.aisdlc.json`.
  - Emit fresh `reports/verification-evidence.json` and confirm full test, BDD, typecheck, and Quality Gate compliance.
- **Verification**: `pnpm test && pnpm run test:bdd && pnpm run verify:all && pnpm run typecheck`

---

## 3. Revision History

| Version | Date | Author / Agent | Change Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-11 | agent-system-architect | Complete verifiable task plan (TSK-091-01..04) under `profile: major` with `6.0.0` version-freeze constraint | CHG-091-OPERATIONAL-MANUALS-AND-SITE |
| **1.1.0** | 2026-12-11 | agent-system-architect | Checkpoint 1 Remediation (Round 1): aligned `implements-contracts` with `generateDashboardReport`/`renderDashboardHtml`, removed `DocsAlignmentContract.verifyVersionFreeze600`, clarified 58 canonical diagnostic codes (50 active `PRODUCT*` + 8 `AISDLC*`), and included `spec-chg-091-operational-manuals-and-site.steps.ts` in `TSK-091-04` | CHG-091-OPERATIONAL-MANUALS-AND-SITE |
