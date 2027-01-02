---
id: MAN-USER-AISDLC
type: user-manual
title: "User Manual: AI-SDLC Framework (v7.1.0)"
status: active
version: "7.1.0"
schema-version: "1.0"
applies-to-version: "v7.1.0"
target-audience:
  - ACT-HUMAN-ENGINEER
  - ACT-PRODUCT-OWNER
  - ACT-TECH-LEAD
  - ACT-AI-AGENT
allowed-roles:
  - ACT-HUMAN-ENGINEER
  - ACT-PRODUCT-OWNER
  - ACT-TECH-LEAD
  - ACT-AI-AGENT
journeys-covered:
  - JRN-AI-ASSISTED-SDLC
use-cases-covered:
  - UC-025-STRUCTURED-JSON-VERIFY
  - UC-026-AGENT-NATIVE-CONFIGS
  - UC-027-ENV-OUTPUT-JSON
  - UC-028-NATIVE-MCP-SERVER
  - UC-029-EXPERT-USER-AGENT
  - UC-030-INIT-AGENT-SCAFFOLDING
  - UC-031-WORKFLOW-AGENT-HANDOFF
  - UC-033-ARCHITECTURE-TEMPLATES
  - UC-036-QUALITY-BASELINE-RATCHET
  - UC-037-SDD-INTEGRATE-CONCURRENCY
  - UC-038-SECURITY-SUPPRESSION-AUDIT
  - UC-039-SCA-VULNERABILITY-DETECTION
  - UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
  - UC-041-BOUNDED-CONTEXT-TEMPLATE
  - UC-042-BOUNDED-CONTEXTS-AND-DOCS
  - UC-043-SARIF-SECURITY-REPORTING
  - UC-047-MCP-SERVER-HARDENING-DLP
  - UC-051-REGULATORY-COMPLIANCE-BUNDLE
  - UC-052-CLI-DOCTOR
  - UC-053-CLI-MIGRATE
  - UC-054-SCA-MAVEN-LICENSE-PURL-FIX
  - UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
  - UC-056-SCA-SBOM-INGESTION
  - UC-057-SARIF-SAST-INGESTION
  - UC-058-POLYGLOT-PII-LOGGING
  - UC-059-POLYGLOT-CLI-ORCHESTRATION
  - UC-060-DOCTOR-SECURITY-TOOLS
  - UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
  - UC-063-UI-E2E-MODALITY-GATE
  - UC-064-REASONING-EFFORT-TRAILER
  - UC-065-CODE-GRAPH-CONTEXT
  - UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY
  - UC-066-MULTILANG-CODE-GRAPH-RESOLUTION
  - UC-068-LANGUAGE-AGNOSTIC-TEST-STACK
  - UC-069-LANGUAGE-AGNOSTIC-CODING-RULES
  - UC-070-BDD-STEP-LANGUAGE-SYNC
  - UC-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
  - UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP
  - UC-073-EXECUTABLE-STRICT-CODING-RULES
  - UC-074-POLYGLOT-LINTER-VERIFY-ALL
  - UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS
  - UC-076-GHERKIN-RESOLVER-MCP-PARITY
  - UC-077-POLYGLOT-VERIFY-PARITY
  - UC-078-INSPECTOR-CODE-GRAPH
  - UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
  - UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
  - UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS
  - UC-083-PDAC-V03-CORE
  - UC-084-GHERKIN-SB-LC-COMPILER
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
  - UC-091-OPERATIONAL-MANUALS-AND-SITE
  - UC-095-OUTPUT-TOKEN-OPTIMIZATION
  - UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
  - UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - UC-099-AST-ANTI-VACUOUS-TEST-GATE
  - UC-OBS-001
supersedes: null
superseded-by: null
---

# MAN-USER-AISDLC: User Manual - AI-SDLC Framework (v7.1.0)

## 1. System Purpose and Audience

The **AI-SDLC Framework (`v7.1.0`)** is a deterministic, polyglot **Spec-Driven Development (SDD)** and **Product Definition as Code (PDaC v0.3)** governance platform. It bridges human product owners, software engineers, tech leads, and autonomous AI coding agents through machine-verifiable specifications, 13 closed arc42/NAF v4 architecture schemas with executable component boundaries, polyglot AST anti-vacuous test verification, cryptographic SHA-256 citation digests, deterministic Gherkin BDD compilation, and 16 automated Quality Gates.

- **Application / System**: AI-SDLC Framework (`@aisdlc/core`, `@aisdlc/cli`, `@aisdlc/mcp`)
- **Software Version**: `v7.1.0` (PDaC `v0.3` / `v1alpha2` schemas + v7 strict arc42 schemas + Gate 16 Anti-Vacuous Test Quality)
- **Target Audience**: Human Engineers (`ACT-HUMAN-ENGINEER`), Product Owners (`ACT-PRODUCT-OWNER`), Tech Leads (`ACT-TECH-LEAD`), and AI Coding Agents (`ACT-AI-AGENT`).

---

## 2. User Role Catalog and Permissions Matrix (RBAC)

AI-SDLC enforces clear separation of duties across human decision-makers and specialist AI agents.

### 2.1 Authorized Role Catalog

| Role Identifier | Role Name | Associated Actor | Description & Responsibility | Access Channel |
| :--- | :--- | :--- | :--- | :--- |
| **`ROLE_PRODUCT_OWNER`** | Product Owner | `ACT-PRODUCT-OWNER` | Defines `UC-*`, `TERM-*`, `LC-*`, `SB-*`, `BR-*`, and approves Gate 1 (`HUMAN_REVIEW_PLAN`) and Product Changes. | Markdown Specs / CLI / Git PR |
| **`ROLE_ENGINEER`** | Human Engineer | `ACT-HUMAN-ENGINEER` | Authors architecture, code, BDD steps, and manuals; runs `aisdlc verify all` and resolves gate diagnostics. | CLI / IDE / Git |
| **`ROLE_TECH_LEAD`** | Tech Lead / Release Manager | `ACT-TECH-LEAD` | Approves `release/*` promotions, security suppressions, and high-risk manual tasks (`HIGH_RISK_MANUAL`). | CLI / GitHub PR / Dashboard |
| **`ROLE_AI_AGENT`** | AI Coding Agent | `ACT-AI-AGENT` | Executes isolated specialist phases (`agent-product-analyst`, `agent-system-architect`, `agent-qa-engineer`, `agent-developer`, `agent-auditor`, `agent-adversary`) via MCP & CLI. | MCP Server (`@aisdlc/mcp`) / CLI |

### 2.2 Access and Capabilities Matrix by Role

| Capability / Workflow | `ROLE_PRODUCT_OWNER` | `ROLE_ENGINEER` | `ROLE_TECH_LEAD` | `ROLE_AI_AGENT` |
| :--- | :---: | :---: | :---: | :---: |
| Author PDaC v0.3 Product Specs (`UC -> TERM -> LC -> SB`) | ✅ Allowed | ✅ Allowed | ✅ Allowed | ✅ Draft (Needs Review) |
| Run Local Pre-Flight & Quality Gates (`aisdlc check`, `verify`) | ✅ Allowed | ✅ Allowed | ✅ Allowed | ✅ Allowed |
| Compile Gherkin & Scaffold Steps (`aisdlc gherkin extract/scaffold`) | ❌ N/A | ✅ Allowed | ✅ Allowed | ✅ Allowed |
| Approve Security Suppressions & `release/*` Merges | ❌ Denied | ❌ Denied | ✅ Allowed | ❌ Forbidden |
| Commit Directly to Protected Branches (`main`, `master`, `release/*`) | ❌ Blocked | ❌ Blocked | ❌ PR Only | ❌ Strictly Forbidden |

---

## 3. Version and User Platform Compatibility Matrix

### 3.1 Package & Protocol Compatibility (`v7.1.0`)

| Component | Package / Version | Schema / Protocol | Compatibility Status | Notes |
| :--- | :---: | :---: | :---: | :--- |
| **Core Engine** | `@aisdlc/core@7.1.0` | PDaC `v0.3` (`v1alpha2`) + v7 arc42 | ✅ Canonical | Pure TypeScript ESM engine (16 Quality Gates). |
| **CLI Adapter** | `@aisdlc/cli@7.1.0` | JSON / SARIF / Text | ✅ Canonical | Supports `--output json`, `--quiet`, `verify architecture`, and `verify test-quality`. |
| **MCP Server** | `@aisdlc/mcp@7.1.0` | Model Context Protocol | ✅ Canonical | 35 tools (incl. `verify_architecture`, `verify_test_quality`), hardened DLP & strict root confinement (`UC-047`, `UC-098`, `UC-099`). |
| **Legacy v6 Specs** | `v6.x` | Manual v6→v7 Migration | ⚠️ Breaking | Requires manual `verification[]`, executable `CMP-*` `architecture-boundaries`, and `type: architecture-decision-record` per `ADR-098`. |

### 3.2 Supported Operating Systems & Polyglot Toolchains

| Environment / Language | Minimum Supported Version | Test & BDD Runners Supported | Mutation Engine (`AISDLC007`) |
| :--- | :---: | :--- | :--- |
| **Node.js / TypeScript** | Node.js `>= 20.0.0` LTS | Vitest, Jest, Cucumber.js, Playwright | StrykerJS |
| **Python** | Python `>= 3.10` | pytest, behave | mutmut |
| **Go** | Go `>= 1.21` | `go test`, godog | gremlins |
| **Rust** | Rust `>= 1.75` | `cargo test`, cucumber-rs | cargo-mutants |
| **.NET / C#** | .NET `>= 8.0` | xUnit, NUnit, Reqnroll / SpecFlow | dotnet-stryker |
| **Java / JVM** | JDK `>= 17` | JUnit 5, Cucumber-JVM | PITest (`pitest-maven` / Gradle) |
| **C / C++** | CMake `>= 3.22` | GoogleTest, Catch2, cucumber-cpp | — |

---

## 4. Application Installation, Access, and Configuration

### 4.1 Installation & Initialization

```bash
# Install CLI globally or run via npx
npm install -g @aisdlc/cli@7.1.0

# Initialize AI-SDLC in a repository (scaffolds .aisdlc.json, specs/, .agent/, CI)
aisdlc init --name my-project

# Diagnose environment health, Git hooks, and polyglot security/mutation tools
aisdlc doctor
```

### 4.2 Configuration Files (`specs/product/config.yaml` and `.aisdlc.json`)

- **`.aisdlc.json`**: Stores project metadata, `version` (`"7.1.0"`), friction profile defaults, and active gate policies.
- **`specs/product/config.yaml`**: PDaC v0.3 configuration declaring `managed-files` digests and `v5-ratchet` exemptions.
- **Policy Files**: `quality-policy.yaml`, `license-policy.yaml`, `privacy-policy.yaml`, `security-policy.yaml`.

### 4.3 Core CLI & MCP Commands

| Command | Purpose |
| :--- | :--- |
| `aisdlc new <kind> <id>` | Scaffold a new PDaC v0.3 artifact (`uc`, `term`, `lc`, `sb`, `br`, `con`, `fr`, `qr`). |
| `aisdlc pdac recite` | Recite the PDaC v0.3 domain graph (`UC -> TERM -> LC -> SB`) and validate `PRODUCT*` / `AISDLC*` rules. |
| `aisdlc gherkin extract` | Compile `SB-*` and `LC-*` specifications into deterministic `.feature` files under `tests/features/`. |
| `aisdlc gherkin scaffold` | Generate RED (failing) step definitions across TypeScript, Python, Go, Rust, C#, Java, and C++. |
| `aisdlc check` / `aisdlc check --fix` | Run pre-flight checks and auto-fix Gherkin sync and SHA-256 citation digests. |
| `aisdlc verify architecture` | **Gate 15**: Audit instantiated arc42/NAF v4 artifacts across all 13 closed schemas, mandatory `verification[]` linkage, anchored `B6-R2` passing evidence, and fresh-disk `code-graph` `CMP-*` `architecture-boundaries` fitness (`verify_architecture` MCP tool). |
| `aisdlc verify test-quality` | **Gate 16**: Run polyglot AST anti-vacuous test verification across TS/JS, Python, Go, Rust, C#, and Java, blocking tautologies, assertionless tests, swallowed exceptions, trivial empty tests, and uncoupled tests (`verify_test_quality` MCP tool). |
| `aisdlc verify all` | Execute all 16 Quality Gates (`quality`, `schemas`, `security`, `traceability`, `governance`, `skills`, `testing`, `licenses`, `duplicates`, `friction`, `pdac`, `privacy`, `gherkin`, `manuals`, `mutation`, `architecture`, `test-quality`). |
| `aisdlc sdd change new <slug>` | Create a new SDD increment (`proposal.md`, `spec.md`, `design.md`, `tasks.md`) under `specs/changes/active/`. |
| `aisdlc sdd integrate <chg-id>` | Promote completed increment specs into the canonical baseline. |
| `aisdlc pr sync` | Synchronize Living PR body, checklist, and verification evidence (`UC-089`). |
| `aisdlc report dashboard -o site/dashboard.html` | Generate the interactive HTML traceability & Operational Manuals dashboard. |
| `aisdlc context pack <TSK-ID>` | Pack minimal token-budgeted context for an SDD task (`get_task_context` MCP tool). |
| `aisdlc migrate` | Upgrade legacy `v5.x` schemas, templates, and agent configs safely to `v6.0.0`. |

---

## 5. Step-by-Step Journey Execution Guide (`JRN-*`)

### 5.1 `JRN-AI-ASSISTED-SDLC`: End-to-End AI-Assisted Spec-Driven Development

- **Linked Use Cases**: All 55 active `UC-*` specifications (`UC-025` through `UC-091`, `UC-OBS-001`).
- **Authorized Actors**: `ACT-PRODUCT-OWNER`, `ACT-HUMAN-ENGINEER`, `ACT-TECH-LEAD`, `ACT-AI-AGENT`.

#### A. Preconditions
1. Repository is initialized with `aisdlc init` and passes `aisdlc doctor`.
2. Work is performed on a dedicated feature/task branch (`feat/<CHG-ID>-<slug>` or `task/<PARENT>/<TSK-ID>-<slug>`), never on `main`, `master`, or `release/*`.

#### B. Step-by-Step Procedure
1. **Product Definition (PDaC v0.3)**: Author or update `UC-*`, `TERM-*`, `LC-*`, `SB-*`, `BR-*`, `CON-*`, `FR-*`, and `QR-*` using `v1alpha2` schemas. Validate with `aisdlc pdac recite`.
2. **BDD Compilation & RED Scaffolding**: Run `aisdlc gherkin extract` and `aisdlc gherkin scaffold` to generate `.feature` files and failing step definitions.
3. **SDD Increment & Design**: Create `specs/changes/active/<chg-id>/` (`aisdlc sdd change new`), cite upstream artifacts with SHA-256 digests (`pdac-scope: cited`), and pass Checkpoint 1 (`agent-auditor` || `agent-adversary`).
4. **Implementation & Verification (GREEN)**: Implement modular Hexagonal code, pass unit/BDD/E2E tests, emit `reports/verification-evidence.json`, and run `aisdlc verify all`.
5. **Living PR & Integration**: Sync PR metadata (`aisdlc pr sync`), pass Checkpoint 2 + `agent-expert-user`, and integrate via `aisdlc sdd integrate`.

---

## 6. Complete Canonical Diagnostic Codes Catalog (58 Codes)

AI-SDLC `v6.0.0` (`CMP-083-PDAC-V03-ENGINE`) implements **58 canonical diagnostic codes** in `packages/core/src/`: **50 active `PRODUCT*` codes** spanning `PRODUCT001`–`PRODUCT113` and **8 `AISDLC*` policy codes** (`AISDLC001`–`AISDLC008`).

> **Reserved / Unassigned Numeric Gaps**: The following numeric ranges in the `PRODUCT*` namespace are intentionally reserved for future PDaC extensions and are not emitted in `v6.0.0`: `PRODUCT015`–`PRODUCT019`, `PRODUCT030`–`PRODUCT032`, `PRODUCT035`–`PRODUCT041`, `PRODUCT043`–`PRODUCT049`, `PRODUCT053`–`PRODUCT059`, `PRODUCT068`–`PRODUCT079`, `PRODUCT082`–`PRODUCT100`, `PRODUCT102`, and `PRODUCT109`–`PRODUCT110`.

### 6.1 `PRODUCT*` Diagnostic Codes (50 Active Codes)

| Code | Severity | Category | Trigger Condition & Meaning | Recommended Corrective Action |
| :--- | :---: | :--- | :--- | :--- |
| **`PRODUCT001`** | `error` | YAML / Parse | Malformed YAML frontmatter, unsafe YAML construct, or duplicate keys. | Fix YAML syntax and remove unsafe tags or duplicate keys. |
| **`PRODUCT002`** | `error` | Schema | Artifact frontmatter fails closed JSON Schema (`v1alpha2`) validation. | Align frontmatter fields with the target `schemas/pdac/*.schema.json`. |
| **`PRODUCT003`** | `error` | Schema | Unknown product artifact `type` in frontmatter. | Use a valid PDaC type (`actor`, `journey`, `use-case`, `domain-term`, `domain-lifecycle`, `structured-behaviour`, `business-rule`, `bounded-context`, `functional-requirement`, `quality-requirement`, `constraint`). |
| **`PRODUCT004`** | `error` | Naming | Artifact `id` does not match the mandatory prefix for its `type` (e.g., `UC-`, `TERM-`, `LC-`, `SB-`). | Rename `id` to match the canonical prefix for its artifact type. |
| **`PRODUCT005`** | `error` | Uniqueness | Duplicate artifact `id` across workspace or duplicate `verification[].id` within a file. | Assign a globally unique `id` to each artifact and verification entry. |
| **`PRODUCT006`** | `error` | Graph Ref | Outgoing reference (`derived-from`, `applies-to`, `uses-terms`, `actors`, `bounded-context`, `business-rules`, `steps`, `lifecycle`) points to an unknown target ID. | Create the missing target artifact or fix the referenced ID. |
| **`PRODUCT007`** | `error` | Graph Ref | `uses-terms` references an artifact whose `type` is not `domain-term` (`TERM-*`). | Ensure `uses-terms` only lists `TERM-*` IDs. |
| **`PRODUCT008`** | `error` | Lifecycle | An `active` artifact references a `retired` target artifact. | Update reference to an active replacement or retire the consumer. |
| **`PRODUCT009`** | `error` | Structure | Missing or out-of-order required `##` headings for the artifact's language (EN/ES). | Restore the required `##` sections in canonical order. |
| **`PRODUCT010`** | `error` | Lifecycle | Duplicate `state.id` or `transition.id` inside an `LC-*` artifact. | Ensure every state and transition ID in `LC-*` is unique. |
| **`PRODUCT011`** | `error` | Lifecycle | An `LC-*` transition references an unknown `from` or `to` state ID. | Declare the missing state in `states[]` or fix the transition endpoint. |
| **`PRODUCT012`** | `error` | Lifecycle | `LC-*` does not have exactly one `initial: true` state. | Mark exactly one state with `initial: true`. |
| **`PRODUCT013`** | `error` | Lifecycle | A `terminal: true` state is used as the `from` source of a transition. | Remove outgoing transitions from terminal states. |
| **`PRODUCT014`** | `error` | Behaviour | `SB-*` `covers-transition.transition` references an unknown transition in the target `LC-*`. | Match `covers-transition.transition` to an existing `LC-*` transition ID. |
| **`PRODUCT020`** | `error` | Change Overlay | Product change `add` operation specifies an `id` that already exists in baseline. | Use `modify` instead of `add`, or choose a new unique ID. |
| **`PRODUCT021`** | `error` | Change Overlay | Product change `modify` operation targets an `id` missing from baseline. | Verify the target ID exists in baseline before modifying. |
| **`PRODUCT022`** | `error` | Change Overlay | Product change `remove` operation targets an `id` missing from baseline. | Remove the obsolete `remove` operation or fix the target ID. |
| **`PRODUCT023`** | `error` | Change Overlay | Duplicate operation `id` inside a single `product-change` `operations[]` list. | Consolidate duplicate operations on the same ID. |
| **`PRODUCT024`** | `error` | Change Overlay | `remove` operation leaves dangling references from `active` baseline artifacts. | Update or remove active consumers before removing the target. |
| **`PRODUCT025`** | `error` | Change Overlay | Two concurrent `product-change` specs modify/remove the same target ID. | Sequence or merge the overlapping product changes. |
| **`PRODUCT026`** | `error` | Change Overlay | Proposed `op.file` in `product-change` does not exist on disk. | Create the proposed file or correct the `file` path. |
| **`PRODUCT027`** | `error` | Change Gov | `base-revision-compatible: false` detected when applying a `product-change`. | Rebase the product change onto the latest baseline revision. |
| **`PRODUCT028`** | `error` | Change Gov | `apply-requested: true` set on a `product-change` whose `status` is not `approved`. | Obtain approval (`status: approved`) before applying. |
| **`PRODUCT029`** | `error` | Impact | Direct model impact in `unaccounted-impacts[]` is not accounted for. | Account for every impacted artifact in `operations[]` or impact acknowledgements. |
| **`PRODUCT033`** | `error` | Impact | `unaffected-impact-stale: true` — unaffected-impact acknowledgement is stale. | Re-verify and refresh impact acknowledgement. |
| **`PRODUCT034`** | `error` | Impact | `apply-requested: true` blocked because unaccounted model impacts remain. | Resolve `PRODUCT029` before requesting apply. |
| **`PRODUCT042`** | `error` | Citations | Malformed SHA-256 citation digest (must match `^(?:sha256:)?[0-9a-f]{64}$`). | Run `aisdlc check --fix` to recompute valid SHA-256 digests. |
| **`PRODUCT050`** | `error` | Config | `specs/product/config.yaml` fails `config.schema.json` validation. | Fix `specs/product/config.yaml` against `schemas/pdac/config.schema.json`. |
| **`PRODUCT051`** | `error` | Config | Managed integration file listed in `config.yaml` was modified by hand (digest mismatch). | Regenerate the managed file via CLI or update its managed digest. |
| **`PRODUCT052`** | `error` | Config | Expected managed integration file declared in `config.yaml` is missing. | Restore or regenerate the missing managed file. |
| **`PRODUCT060`** | `error` | Citations | SDD consumer citation references an unresolved target ID. | Ensure the cited ID exists in `specs/product/`, `architecture/`, `security/`, or `privacy/`. |
| **`PRODUCT061`** | `error` | Citations | Stale SHA-256 citation digest (upstream artifact changed since citation). | Run `aisdlc check --fix` after reviewing upstream changes. |
| **`PRODUCT062`** | `error` | Citations | Embedded PDaC projection contains `<!-- pdac:projection:tampered -->`. | Regenerate the embedded projection cleanly without manual tampering. |
| **`PRODUCT063`** | `error` | Citations | Citation `anchor` string not found in target artifact body or frontmatter. | Update `anchor` to match an existing heading/token in the target. |
| **`PRODUCT064`** | `error` | SDD Scope | SDD consumer document under `specs/changes/` is missing `pdac-scope`. | Add `pdac-scope: cited` (with `citations[]`) or `pdac-scope: none` (with `pdac-scope-reason`). |
| **`PRODUCT065`** | `error` | SDD Scope | `pdac-scope: cited` declared with zero `citations[]`. | Add at least one valid citation or switch to `pdac-scope: none` with reason. |
| **`PRODUCT066`** | `error` | SDD Scope | `pdac-scope: none` declared with empty `pdac-scope-reason` or non-empty `citations[]`. | Provide `pdac-scope-reason` and ensure `citations[]` is empty. |
| **`PRODUCT067`** | `error` | Citations | Dual citation carrier (both frontmatter `citations[]` and `.citations.yaml` sidecar) or orphan sidecar. | Use only one citation carrier and remove orphan `.citations.yaml` files. |
| **`PRODUCT080`** | `error` | Evidence | Malformed `verification-evidence` JSON/YAML, size > 5 MiB, unsafe keys, or schema violation. | Regenerate `reports/verification-evidence.json` via `aisdlc pdac recite` / test runner. |
| **`PRODUCT081`** | `error` | Evidence | Disallowed evidence target kind or duplicate `test-id` / `external-test-id`. | Cite only allowed verifiable types (`FR`, `QR`, `CON`, `SB`, `LC`, `SEC-REQ`, `PRIV-REQ`) with unique test IDs. |
| **`PRODUCT101`** | `warning` | Naming | Product artifact filename does not match canonical lowercase `<id>.md`. | Rename file to `<id.toLowerCase()>.md`. |
| **`PRODUCT103`** | `warning` | Graph | Requirement (`FR-*`, `QR-*`) is unreachable from any `ACT-*` actor. | Link the requirement to a `UC-*` / `JRN-*` / `ACT-*` chain. |
| **`PRODUCT104`** | `warning` | Lifecycle | An `active` artifact references a `deprecated` target artifact. | Plan migration to the superseding active artifact. |
| **`PRODUCT105`** | `warning` | Graph | `BR-*` business rule has 0 consumers. | Reference the business rule from relevant `UC-*` or `SB-*` artifacts, or retire it. |
| **`PRODUCT106`** | `warning` | Graph | `TERM-*` domain term has 0 `uses-terms` consumers. | Reference the domain term via `uses-terms` in `UC-*`, `BR-*`, or `SB-*`. |
| **`PRODUCT107`** | `warning` | Graph | `BC-*` bounded context has 0 owned domain language artifacts. | Associate `TERM-*` or `LC-*` artifacts with the bounded context. |
| **`PRODUCT108`** | `warning` | Change Gov | `product-change` has `status: approved` while `## Open Questions` still has list items. | Resolve and clear open questions before approval. |
| **`PRODUCT111`** | `warning` | Provenance | Draft artifact has `provenance.confidence: low`. | Review and refine with human Product Owner before promoting to `active`. |
| **`PRODUCT112`** | `warning` | Lifecycle | State in an `active` `LC-*` is unreachable from the initial state. | Add a valid transition path from the initial state or remove the dead state. |
| **`PRODUCT113`** | `warning` | Lifecycle | Active `LC-*` transition lacks an active `SB-*` (`covers-transition`). | Author an active `SB-*` covering the transition. |

### 6.2 `AISDLC*` Policy Diagnostic Codes (8 Active Codes)

| Code | Severity | Policy Area | Trigger Condition & Meaning | Recommended Corrective Action |
| :--- | :---: | :--- | :--- | :--- |
| **`AISDLC001`** | `error` | Bilingual & SB Syntax | Mixed EN/ES `##` headings in an artifact, or `SB-*` clause starts with a Gherkin keyword (`GIVEN`/`WHEN`/`THEN`/`AND`/`DADO`/`CUANDO`/`ENTONCES`/`Y`/`PERO`). | Use homogeneous EN or ES headings and write `SB-*` clauses without leading Gherkin keywords. |
| **`AISDLC002`** | `error` | Lifecycle Topology | `LC-*` lacks `1` initial + `>=1` intermediate + `>=1` terminal state, or has invalid `[STATE -> NOMINAL\|FAIL]` polarity markers. | Ensure 1 initial, >=1 intermediate, >=1 terminal state, and single polarity on terminal states only. |
| **`AISDLC003`** | `error` | Lifecycle Deadlock | Non-terminal state in `LC-*` cannot reach any terminal state. | Add transitions so every non-terminal state has a path to a terminal state. |
| **`AISDLC004`** | `error` | UC Failure Parity | Duplicate `[PRE-N]` in `UC-*`, `[FAIL-N -> PRE-X]` targeting unknown precondition, or missing 1:1 `SB-*` `[COVERS: FAIL-N]`. | Fix precondition IDs and ensure every `[FAIL-N]` has a matching `SB-*` `[COVERS: FAIL-N]`. |
| **`AISDLC005`** | `error` | BDD Step Parity | Generated `.feature` scenario lacks an implemented executable step definition or evidence mapping. | Implement all step definitions in `tests/steps/` and run `aisdlc verify gherkin`. |
| **`AISDLC006`** | `error` | Verification Evidence | Missing/unconfined `reports/verification-evidence.json`, HEAD revision mismatch, stale citation digest, non-passed outcome, or active `SB-*` lacking passing evidence. | Run the test/BDD suite to emit fresh `reports/verification-evidence.json` matching current Git `HEAD`. |
| **`AISDLC007`** | `error` | Mutation Testing | Mutation test tool missing/untrusted, malformed report (Stryker/PITest/mutmut/cargo-mutants/gremlins), path escape, or mutation score below ratchet. | Run `aisdlc verify mutation --run --ratchet` and strengthen unit tests to kill surviving mutants. |
| **`AISDLC008`** | `error` | Requirement Parity | `FR-*`, `QR-*`, `SEC-REQ-*`, or `PRIV-REQ-*` lacks `verification[].scenario-ref`, or `SEC-REQ-*`/`PRIV-REQ-*` lacks `quality-attribute` / `applies-to`. | Add `verification[].scenario-ref` (and `quality-attribute` + `applies-to` for security/privacy requirements). |

---

## 7. Frequently Asked Questions (FAQ) and Support

- **Why does `aisdlc verify all` fail with `PRODUCT061` after I edited a product spec?**
  Downstream SDD documents (`spec.md`, `design.md`) store a SHA-256 digest of cited specs. Run `aisdlc check --fix` after reviewing the upstream change to refresh digests.
- **How do I add a new language or test runner?**
  AI-SDLC auto-detects TypeScript/JavaScript, Python, Go, Rust, .NET, Java/JVM, and C/C++. Run `aisdlc doctor` to inspect detected toolchains and missing binaries.
- **Why are edits to `main` or `release/*` blocked?**
  Commandment 1 of `AGENTS.md` and `.git/hooks/pre-commit` forbid direct edits/commits on protected branches. Always create a `feat/<CHG-ID>-*` or `task/*` branch first.
- **How do I optimize output tokens during incremental development (`UC-095-OUTPUT-TOKEN-OPTIMIZATION`)?**
  Use `aisdlc verify quality --files <paths...>` to run AST quality checks strictly on modified workspace-confined files (failing closed on traversal, missing targets, or `--update-baseline`), keep `design.md` contract-only with `patch` sizing `<= 2` files, and follow the non-overlapping QA/Dev test boundary (`agent-qa-engineer` owns BDD/E2E, `agent-developer` owns per-function unit tests).
- **How does indirect line coverage work for `private` / non-public methods (`UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE`)?**
  Gate 1 merges line-level hits from LCOV, Cobertura XML (including recursive `.NET` `TestResults`), JaCoCo XML, and Go coverprofile using exact `[line, endLine]` bounds. By default (`thresholds.test_enforcement.indirect_coverage_scope: 'non-public'`), indirect coverage satisfies non-public helpers while `public`/exported methods still require direct unit tests. Set `all` or `none` in `quality-policy.yaml` to adjust.
- **How do I query bidirectional callers/callees, Razor/Blazor files, and compact subgraphs via `query_code_graph` (`UC-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`)?**
  Invoke `query_code_graph` with `target` (exact path, symbol, basename, case-insensitive match, or `>= 3`-char substring), optional `direction` (`'both'` default, `'in'`, or `'out'`), and optional `compact` (`true` default to trim neighbor hashes/non-exported symbols while preserving full hop-0 nodes). Configure the default workspace root via `params.root`, CLI `--root`, `AISDLC_WORKSPACE_ROOT`, or MCP `roots/list` within FS-jail confinement.
- **How do I use Gate 15 (`aisdlc verify architecture`) and migrate from v6.x to v7.0.0 (`UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`)?**
  In AI-SDLC `v7.0.0`, all 13 closed arc42 schemas (`3 minimal + 10 full`) strictly require `verification[]` (`minItems: 1`, using `kind: non-executable` with a non-blank `rationale` for non-runtime sections) and every executable `CMP-*` (`implementation-type` in `service|dll|function`) requires `architecture-boundaries` (`source-paths` + optional `allowed-dependencies`/`forbidden-dependencies`; `composite` components require `level: 1`). Legacy `type: adr` is rejected in favor of `type: architecture-decision-record`. Run `aisdlc verify architecture` (or MCP `verify_architecture`) to verify test linkage, anchored `B6-R2` evidence in `reports/verification-evidence.json`, and fresh-disk `code-graph` component boundaries. Manual v6→v7 migration steps are documented in `specs/architecture/ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS.md`.
- **How do I run Gate 16 (`aisdlc verify test-quality` / MCP `verify_test_quality`) to prevent vacuous test theater (`UC-099-AST-ANTI-VACUOUS-TEST-GATE`)?**
  Run `aisdlc verify test-quality` (`pnpm run verify:test-quality`) or MCP `verify_test_quality` (also orchestrated automatically inside `aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })`). Gate 16 statically analyzes TypeScript/JavaScript tests via native `ts-morph` AST and Python, Go, Rust, C#, and Java tests via linear comment- and string-stripped structural scanners, failing closed on all 5 vacuous test classes (`TAUTOLOGICAL_ASSERTION`, `ASSERTIONLESS_TEST`, `SWALLOWED_EXCEPTION`, `TRIVIAL_EMPTY_TEST`, `NO_SUT_COUPLING_TEST`) with strict workspace confinement and privacy-minimized diagnostics.

---

## 8. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **7.1.0** | 2027-01-01 | `agent-developer` | Updated User Manual for AI-SDLC v7.1.0: added `UC-099-AST-ANTI-VACUOUS-TEST-GATE`, dedicated Gate 16 (`aisdlc verify test-quality` / MCP `verify_test_quality`), and polyglot AST anti-vacuous test discipline across 6 language ecosystems. | CHG-099 (TSK-099-04) |
| **7.0.0** | 2026-12-30 | `agent-developer` | Updated User Manual for AI-SDLC v7.0.0: added `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`), mandatory `verification[]` & executable `CMP-*` `architecture-boundaries` across all 13 closed arc42 schemas, and v6→v7 migration guide (`ADR-098`). | CHG-098 (TSK-098-06) |
| **6.0.0** | 2026-12-11 | `agent-developer` | Initial English User Manual for AI-SDLC v6.0.0 covering 100% of `JRN-*`, `UC-*`, and all 58 canonical diagnostic codes (`PRODUCT001`–`113`, `AISDLC001`–`008`). | CHG-091 (TSK-091-01) |
