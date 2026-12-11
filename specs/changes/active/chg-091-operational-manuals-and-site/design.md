---
id: DSG-CHG-091-OPERATIONAL-MANUALS-AND-SITE
type: spec-design
change-id: CHG-091-OPERATIONAL-MANUALS-AND-SITE
title: "Technical Design: v6.0.0 Operational Manuals, Documentation Alignment, and GitHub Pages Dashboard"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-091-OPERATIONAL-MANUALS-AND-SITE"
architecture-component: "CMP-CORE"
architecture-components:
  - "CMP-CORE"
  - "CMP-CLI"
  - "CMP-MCP-SERVER"
  - "CMP-083-PDAC-V03-ENGINE"
enclave: "SEC-ENC-DMZ"
status: draft
pdac-scope: cited
contracts:
  - ManualsVerificationContract.scanManualsInWorkspace
  - ManualsVerificationContract.verifyManuals
  - DashboardReporterContract.generateDashboardReport
  - DashboardReporterContract.renderDashboardHtml
citations:
  - id: UC-091-OPERATIONAL-MANUALS-AND-SITE
    digest: sha256:df05c5a8e21cabad19dc086775026077a6494b34a2a21bd13d298429cb2b6977
    comment: Primary Use Case for CHG-091 (GitHub Issue #255)
  - id: BR-SPEC-TRACEABILITY-INVARIANT
    digest: sha256:7edac9050433a4e89b3c0c13689cdc81d6ce16937d08ab462c271ce4612867fe
    comment: Canonical traceability invariant governing UC-091
  - id: SB-091-NOMINAL-MANUALS-AND-SITE
    digest: sha256:2679f7172086ddf880081cb6cc8e33a962d2ac6f7db59442faf7199ecb57adf0
    comment: Nominal structured behaviour verifying 100% manual coverage, doc alignment, site dashboard, and 6.0.0 preservation
  - id: SB-091-FAIL-1-MANUALS-COVERAGE-GUARD
    digest: sha256:70e3bfed38ad3a4de8e498c8e8271b845c356b4a7c2bb21b3c60ad5d68b7b77d
    comment: Failure scenario verifying coverage gap detection, diagnostic catalog completeness, and 6.0.0 version freeze
  - id: CMP-CORE
    digest: sha256:3c0c86c308b888a0c7e8c773eb004744518a3f04bea34cb73d4668c2952caedc
    comment: Core engine component owning verifyManuals, dashboard generator, and package README
  - id: CMP-CLI
    digest: sha256:557b6957fbf74aed73c0507e2c77424a1c3b9d49f5f7d147a108cb66056e5ea4
    comment: CLI driving adapter exposing report dashboard, verify commands, and CLI README
  - id: CMP-MCP-SERVER
    digest: sha256:712112abd67def3509749804779698abd4dac6ce3a9b70dee530f057f3dfba31
    comment: MCP server adapter documented across READMEs and operational manuals
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:bf28d50e9d044b04c737566d61df739c5fc724a7fcaeb42262c323119ac8a7b7
    comment: PDaC v0.3 engine component owning PRODUCT001-113 and AISDLC001-008 diagnostic codes and TERM/LC/SB/CON graph nodes
---

# Technical Design: CHG-091-OPERATIONAL-MANUALS-AND-SITE

> **Version Freeze Constraint**: Friction profile is `major` (enforcing strict `verifyManuals` 100% coverage) with **NO version bump** — keep `6.0.0` across root `package.json`, `packages/*/package.json`, and `.aisdlc.json`, and do **NOT** create any `.changeset/*.md` file that would bump to `7.0.0`.

## 1. Architectural Mapping & Component Reuse (Simplicity First / YAGNI)

`CHG-091` reuses the existing architecture building blocks (`CMP-CORE`, `CMP-CLI`, `CMP-MCP-SERVER`, `CMP-083-PDAC-V03-ENGINE`) with **zero new `CMP-*` files** and **zero new external dependencies**:

- **Operational Manuals Discovery & Strict Verification (`CMP-CORE` & `CMP-083-PDAC-V03-ENGINE`)**:
  - `packages/core/src/verifiers/manuals.ts` (`scanManualsInWorkspace` and `verifyManuals`) scans `manuals/`, `specs/manuals/`, and `docs/manuals/` for `MAN-USER-*` (`type: user-manual`) and `MAN-PROD-*` (`type: production-manual`) documents.
  - Because `CHG-091` uses `profile: major`, `verifyManuals` automatically activates `STRICT_RELEASE` enforcement (`isStrictEnforcement` returns `true` when `profile === 'major'`), turning any uncovered `JRN-*`, `UC-*`, `CMP-*`, or `SEC-ENC-*` into a blocking violation.
  - Authoring `manuals/man-user-aisdlc.md` (`id: MAN-USER-AISDLC`) and `manuals/man-prod-aisdlc.md` (`id: MAN-PROD-AISDLC`) in **English** directly under `manuals/` guarantees deterministic discovery by both `verifyManuals` and the dashboard generator.
  - `manuals/man-user-aisdlc.md` includes frontmatter `journeys-covered` and `use-cases-covered` covering 100% of active `JRN-*` and `UC-*` artifacts, plus a complete English reference catalog of all **58 canonical implemented diagnostic codes** found in `packages/core/src/`: the **50** active `PRODUCT*` codes spanning `PRODUCT001`–`PRODUCT113` (explicitly noting reserved/unassigned numeric gaps) plus all **8** `AISDLC001`–`AISDLC008` codes, cross-checked directly against `packages/core/src/` (`CMP-083-PDAC-V03-ENGINE`).
  - `manuals/man-prod-aisdlc.md` includes frontmatter `components-covered` and `enclaves-involved` covering 100% of active `CMP-*` components (from both `architecture/components/` and `specs/architecture/`) and any active `SEC-ENC-*` enclaves, plus v6.0.0 operational runbooks for `CMP-CORE`, `CMP-CLI`, `CMP-MCP-SERVER`, and `CMP-083-PDAC-V03-ENGINE`.
  - `examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md` and `examples/sentinel-core/manuals/MAN-PROD-SENTINELCORE.md` are updated for v6.0.0 / PDaC v0.3 alignment and must pass `verifyManuals({ rootDir: 'examples/sentinel-core', strict: true })` at 100%.
- **Package & Process Documentation (`CMP-CORE`, `CMP-CLI`, `CMP-MCP-SERVER`, `CMP-083-PDAC-V03-ENGINE`)**:
  - Synchronize all 5 `README.md` files (root `README.md`, `packages/core/README.md`, `packages/cli/README.md`, `packages/mcp/README.md`, `process/README.md`) to reflect v6.0.0 capabilities, PDaC v0.3 (`UC -> TERM -> LC -> SB`, `v1alpha2`, `PRODUCT001`–`113`, `AISDLC001`–`008`), `aisdlc pr sync`, and operational manuals.
  - Synchronize `process/09_agent_protocols.md`, `process/10_quality_management_and_release_gates.md`, and `process/11_git_branching_and_lifecycle.md` with v6.0.0 / PDaC v0.3 workflows, strict manuals verification, and Living PR lifecycle sync.
- **GitHub Pages & Live Traceability Dashboard (`CMP-CLI` & `CMP-CORE`)**:
  - Update `site/index.html` to showcase v6.0.0 and PDaC v0.3 capabilities, linking directly to the refreshed traceability dashboard and operational manuals.
  - Regenerate `site/dashboard.html` via `node packages/cli/dist/index.js report dashboard -o site/dashboard.html` so it renders PDaC v0.3 graph nodes (`TERM`, `LC`, `SB`, `CON`) and displays **100% coverage** in the Operational Manuals tab.

### Component Interaction & Artifact Flow Diagram (Mermaid)

```mermaid
flowchart TD
    subgraph Specs["Canonical v6.0.0 / PDaC v0.3 Baselines"]
        PROD["specs/product/ (JRN-*, UC-*, TERM-*, LC-*, SB-*, CON-*)"]
        ARCH["architecture/components/ & specs/architecture/ (CMP-*, SEC-ENC-*)"]
        CODES["CMP-083-PDAC-V03-ENGINE (PRODUCT001-113, AISDLC001-008)"]
    end

    subgraph Manuals["English Operational Manuals (TSK-091-01)"]
        MAN_USER["manuals/man-user-aisdlc.md (MAN-USER-AISDLC)"]
        MAN_PROD["manuals/man-prod-aisdlc.md (MAN-PROD-AISDLC)"]
        SENTINEL["examples/sentinel-core/manuals/"]
    end

    subgraph Docs["Package & Process Docs (TSK-091-02)"]
        READMES["5 README.md (root, core, cli, mcp, process)"]
        PROC["process/09, 10, 11 guides"]
    end

    subgraph Site["GitHub Pages & Dashboard (TSK-091-03)"]
        IDX["site/index.html"]
        DASH["site/dashboard.html (report dashboard)"]
    end

    subgraph Verification["BDD & Strict Gates (TSK-091-04)"]
        VMAN["verifyManuals({ strict: true }) (CMP-CORE)"]
        BDD["tests/steps/sb-091-*.steps.ts & spec-chg-091-*.steps.ts"]
        VFREEZE["Version Freeze Guard (6.0.0 preserved)"]
    end

    PROD --> MAN_USER
    CODES --> MAN_USER
    ARCH --> MAN_PROD
    MAN_USER --> VMAN
    MAN_PROD --> VMAN
    SENTINEL --> VMAN
    VMAN --> DASH
    PROD --> DASH
    ARCH --> DASH
    READMES --> IDX
    PROC --> IDX
    VMAN --> BDD
    DASH --> BDD
    VFREEZE --> BDD
```

### Verification Sequence Diagram (Mermaid)

```mermaid
sequenceDiagram
    actor Dev as ACT-HUMAN-ENGINEER / ACT-AI-AGENT
    participant CLI as aisdlc CLI (CMP-CLI)
    participant Core as verifyManuals & Dashboard (CMP-CORE)
    participant BDD as Cucumber / Vitest Suite (TSK-091-04)

    Dev->>CLI: node packages/cli/dist/index.js report dashboard -o site/dashboard.html
    CLI->>Core: scanManualsInWorkspace + buildGraph + verifyManuals({ strict: true })
    Core-->>CLI: 100% Operational Manuals + PDaC v0.3 nodes (TERM, LC, SB, CON)
    CLI-->>Dev: Updated site/dashboard.html
    Dev->>BDD: pnpm test && pnpm run test:bdd
    BDD->>Core: Assert root & sentinel-core verifyManuals({ strict: true }) === 100%
    BDD->>Core: Assert PRODUCT001-113 & AISDLC001-008 catalog completeness
    BDD->>Core: Assert negative coverage-gap & version-drift (> 6.0.0) guards fail closed
    BDD-->>Dev: Pass + fresh reports/verification-evidence.json
```

---

## 2. Verification Contracts (`design.md` -> `tasks.md`)

1. **`ManualsVerificationContract.scanManualsInWorkspace`**:
   - Discovers `manuals/man-user-aisdlc.md` (`id: MAN-USER-AISDLC`, `type: user-manual`) and `manuals/man-prod-aisdlc.md` (`id: MAN-PROD-AISDLC`, `type: production-manual`) in root, and `MAN-USER-SENTINELCORE` / `MAN-PROD-SENTINELCORE` in `examples/sentinel-core/manuals/`.
2. **`ManualsVerificationContract.verifyManuals`**:
   - Executes in strict mode (`{ strict: true }`, also auto-enabled by `profile: major`), verifying `userCoveragePct === 100`, `productionCoveragePct === 100`, `uncoveredJourneys.length === 0`, `uncoveredUseCases.length === 0`, `uncoveredComponents.length === 0`, `uncoveredEnclaves.length === 0`, and `violations.length === 0`.
   - Fails closed with explicit `violations` when any manual is missing or any active `JRN-*`, `UC-*`, `CMP-*`, or `SEC-ENC-*` is omitted.
3. **`DashboardReporterContract.generateDashboardReport` & `DashboardReporterContract.renderDashboardHtml`**:
   - Regenerates `site/dashboard.html` embedding PDaC v0.3 node types (`TERM`, `LC`, `SB`, `CON`) and the Operational Manuals tab reporting 100% coverage (and reflecting coverage gaps when manuals are incomplete).
4. **Executable BDD Step Coverage (`AISDLC005`) & `6.0.0` Version-Freeze Verification**:
   - `TSK-091-04` implements executable Cucumber step definitions across all three generated step files (`tests/steps/sb-091-nominal-manuals-and-site.steps.ts`, `tests/steps/sb-091-fail-1-manuals-coverage-guard.steps.ts`, and `tests/steps/spec-chg-091-operational-manuals-and-site.steps.ts`) plus automated tests verifying: (a) root `package.json`, `packages/core/package.json`, `packages/cli/package.json`, `packages/mcp/package.json`, and `.aisdlc.json` remain pinned at `6.0.0` with no `.changeset/*.md` bumping to `7.0.0`, and (b) `manuals/man-user-aisdlc.md` documents all 58 canonical implemented diagnostic codes (50 active `PRODUCT*` codes across `PRODUCT001`–`PRODUCT113` with reserved/unassigned gaps explicitly noted, plus all 8 `AISDLC001`–`AISDLC008` codes) cross-checked against `packages/core/src/`.

---

## 3. License, Security & Privacy Compliance
- **License Compliance (`license-policy.yaml`)**: Zero new third-party dependencies.
- **Security & Privacy (`privacy-policy.yaml`)**: No runtime attack surface or PII data flows are added; all manuals, docs, and generated HTML contain strictly public technical documentation and repo-relative paths.

---

## 4. Revision History

| Version | Date | Author | Change Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-11 | agent-system-architect | Initial technical design for CHG-091 (v6.0.0 Operational Manuals, Documentation Alignment, and GitHub Pages Dashboard under `profile: major` with `6.0.0` version freeze) | CHG-091-OPERATIONAL-MANUALS-AND-SITE |
| **1.1.0** | 2026-12-11 | agent-system-architect | Checkpoint 1 Remediation (Round 1): aligned contracts with real `@aisdlc/core` exports (`generateDashboardReport`, `renderDashboardHtml`), removed non-existent `verifyVersionFreeze600` contract, specified exact 58 canonical diagnostic codes (50 active `PRODUCT*` across `001`–`113` with gaps noted + 8 `AISDLC001`–`008`), and explicitly included `tests/steps/spec-chg-091-operational-manuals-and-site.steps.ts` for `AISDLC005` compliance | CHG-091-OPERATIONAL-MANUALS-AND-SITE |
