---
id: MAN-PROD-AISDLC
type: production-manual
title: "Production & Operations Manual: AI-SDLC Framework (v7.1.0)"
status: active
version: "7.1.0"
schema-version: "1.0"
applies-to-version: "v7.1.0"
target-audience:
  - devops-engineer
  - sre-engineer
  - release-manager
  - secops
components-covered:
  - CMP-051-REGULATORY-COMPLIANCE-ENGINE
  - CMP-052-DOCTOR-ENGINE
  - CMP-053-MIGRATE-ENGINE
  - CMP-054-SCA-LICENSE-RESOLUTION
  - CMP-057-SARIF-SAST-INGESTION
  - CMP-058-POLYGLOT-PII-LOGGING
  - CMP-059-POLYGLOT-CLI-ORCHESTRATION
  - CMP-060-DOCTOR-SECURITY-TOOLS
  - CMP-063-UI-E2E-MODALITY-GATE
  - CMP-064-REASONING-EFFORT-TRAILER
  - CMP-065-CODE-GRAPH-CONTEXT-ENGINE
  - CMP-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY
  - CMP-068-LANGUAGE-AGNOSTIC-TEST-STACK
  - CMP-069-LANGUAGE-AGNOSTIC-CODING-RULES
  - CMP-070-BDD-STEP-LANGUAGE-SYNC
  - CMP-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX
  - CMP-072-POLYGLOT-REGISTRY-BDD-JVM-CPP
  - CMP-073-EXECUTABLE-STRICT-CODING-RULES
  - CMP-074-POLYGLOT-LINTER-VERIFY-ALL
  - CMP-075-POLYGLOT-CODING-RULES-ANTIBYPASS
  - CMP-076-GHERKIN-RESOLVER-MCP-PARITY
  - CMP-077-POLYGLOT-VERIFY-PARITY
  - CMP-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS
  - CMP-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
  - CMP-081-UNIFY-YAML-FRONTMATTER-CITATIONS
  - CMP-083-PDAC-V03-ENGINE
  - CMP-095-OUTPUT-TOKEN-OPTIMIZATION
  - CMP-096-POLYGLOT-INDIRECT-COVERAGE
  - CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS
  - CMP-CLI
  - CMP-CORE
  - CMP-MCP-SERVER
  - CMP-OBSERVABILITY
enclaves-involved: []
supersedes: null
superseded-by: null
---

# MAN-PROD-AISDLC: Production & Operations Manual - AI-SDLC Framework (v7.1.0)

## 1. Deterministic Release Regeneration (Reproducible Builds)

This manual specifies the operational procedures required to deterministically build, verify, package, and release the **AI-SDLC Framework (`v7.1.0`)** monorepo (`@aisdlc/core`, `@aisdlc/cli`, `@aisdlc/mcp`).

### 1.1 Source Code Baseline

- **Canonical Repository**: `https://github.com/altromon/AI-SDLC.git`
- **Release Version**: `v7.1.0` (pinned across root `package.json`, `packages/*/package.json`, and `.aisdlc.json`)
- **Clean Checkout Command**:
  ```bash
  git clone https://github.com/altromon/AI-SDLC.git
  cd AI-SDLC
  git checkout tags/v7.1.0
  ```

### 1.2 Frozen Toolchains and Build Tool Matrix

| Tool / Runtime | Approved Version | Purpose |
| :--- | :--- | :--- |
| **Node.js LTS** | `>= 20.x` (Recommended `v22.x LTS`) | ESM runtime & Vitest/Cucumber execution |
| **pnpm** | `10.x` (`packageManager` pinned) | Deterministic monorepo workspace manager |
| **TypeScript (`tsc`)** | `5.x` (Pinned in `devDependencies`) | Strict ESM compilation (`pnpm run typecheck`) |

### 1.3 Libraries, Dependencies, and Supply-Chain Governance

- **Immutable Lockfile**: `pnpm-lock.yaml` (`pnpm install --frozen-lockfile` mandatory in CI).
- **SBOM Inventory**: CycloneDX JSON generated in `reports/sbom-cyclonedx.json` during release compliance consolidation.
- **OSS License Governance**: Enforced via `license-policy.yaml` and `pnpm run verify:licenses` (blocks `GPL`, `AGPL`, `SSPL`, `BSL` without explicit human exception).

### 1.4 Step-by-Step Deterministic Build & Verification Procedure

```bash
# 1. Hermetic dependency installation
pnpm install --frozen-lockfile

# 2. Build all workspace packages (@aisdlc/core, @aisdlc/cli, @aisdlc/mcp)
pnpm run build

# 3. Strict TypeScript typechecking
pnpm run typecheck

# 4. Run full automated unit, integration, and BDD suites
pnpm test && pnpm run test:bdd

# 5. Execute all 16 Quality Gates (including PDaC v0.3, Manuals, Mutation Ratchet, Gate 15 Architecture Verification, and Gate 16 Anti-Vacuous Test Quality)
pnpm run verify:architecture && pnpm run verify:test-quality && pnpm run verify:all
```

---

## 2. Architecture Topology and Component Inventory (`CMP-*`)

AI-SDLC follows a modular **Hexagonal Architecture (Ports & Adapters)** across three publishable npm packages and 30 active architectural components:

### 2.1 Core & Driving Adapters

| Component ID | Package / Layer | Operational Responsibility |
| :--- | :--- | :--- |
| **`CMP-CORE`** | `@aisdlc/core` | Pure domain & verification engine (`verifyManuals`, Quality Gates, Dashboard generator, SDD integration). |
| **`CMP-CLI`** | `@aisdlc/cli` | CLI driving adapter (`aisdlc init`, `check`, `verify`, `pdac`, `gherkin`, `pr sync`, `report dashboard`, `doctor`, `migrate`). |
| **`CMP-MCP-SERVER`** | `@aisdlc/mcp` | Model Context Protocol server exposing hardened tools (`get_task_context`, `query_code_graph`, `search_specs`, `verify_*`, `sdd_*`). |
| **`CMP-OBSERVABILITY`** | `@aisdlc/core` | Structured JSON logging (`ILogger`), W3C tracing (`ITracer`), Prometheus metrics (`IMetricsRegistry`), and PII redaction (`OBS_STORAGE_PATH`). |

### 2.2 PDaC v0.3, BDD & Traceability Engines

| Component ID | Domain Focus |
| :--- | :--- |
| **`CMP-083-PDAC-V03-ENGINE`** | PDaC v0.3 (`v1alpha2`) schema registry, bilingual section validator, `UC -> TERM -> LC -> SB` graph engine, and 58 canonical diagnostic codes (`PRODUCT001`–`113`, `AISDLC001`–`008`). |
| **`CMP-081-UNIFY-YAML-FRONTMATTER-CITATIONS`** | Unified YAML frontmatter citation parser and SHA-256 LF-normalized digest verifier. |
| **`CMP-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS`** | Synchronizes `.agent/` skills, agent templates, and prose citation digests. |
| **`CMP-065-CODE-GRAPH-CONTEXT-ENGINE`** | AST symbol & code graph indexer (`query_code_graph`, `get_task_context`) for token-budgeted context packing. |
| **`CMP-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY`** | Context budget enforcement and cross-IDE agent rule consistency. |
| **`CMP-070-BDD-STEP-LANGUAGE-SYNC`** | Deterministic BDD step synchronization and language parity enforcement. |
| **`CMP-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX`** | Polyglot `.feature` step scaffolding across TS, Python, Go, Rust, C#, Java, and C++. |
| **`CMP-072-POLYGLOT-REGISTRY-BDD-JVM-CPP`** | Polyglot registry support for JVM (JUnit/Cucumber-JVM) and C++ (GoogleTest/Catch2). |
| **`CMP-076-GHERKIN-RESOLVER-MCP-PARITY`** | Parity between CLI `gherkin` commands and MCP server tools. |

### 2.3 Polyglot Quality, Security, Privacy, SCA & Operations Engines

| Component ID | Domain Focus |
| :--- | :--- |
| **`CMP-051-REGULATORY-COMPLIANCE-ENGINE`** | CycloneDX SBOM, `THIRD_PARTY_NOTICES.md`, EU AI Act / ISO 42001 / NIST SSDF evidence bundles. |
| **`CMP-052-DOCTOR-ENGINE`** | Environment health diagnostics, Git hooks, and runtime checks (`aisdlc doctor`). |
| **`CMP-053-MIGRATE-ENGINE`** | Safe schema, template, and policy migration (`aisdlc migrate`) with backup & policy-ratchet protection. |
| **`CMP-054-SCA-LICENSE-RESOLUTION`** | Maven/PURL and multi-ecosystem dependency license resolution. |
| **`CMP-057-SARIF-SAST-INGESTION`** | Native SARIF 2.1.0 SAST ingestion and security suppression auditing. |
| **`CMP-058-POLYGLOT-PII-LOGGING`** | Polyglot PII detection & `[REDACTED]` log enforcement (`privacy-policy.yaml`). |
| **`CMP-059-POLYGLOT-CLI-ORCHESTRATION`** | Unified polyglot CLI orchestration for multi-language repositories. |
| **`CMP-060-DOCTOR-SECURITY-TOOLS`** | Security tool availability checks (Semgrep, Gitleaks, Trivy, Syft, Grype) in `aisdlc doctor`. |
| **`CMP-063-UI-E2E-MODALITY-GATE`** | UI/E2E test modality gate verification across Web, Desktop, Console/TUI, and Mobile. |
| **`CMP-064-REASONING-EFFORT-TRAILER`** | `AI-Reasoning-Effort` and `AI-Model` Git commit trailer injection & audit. |
| **`CMP-068-LANGUAGE-AGNOSTIC-TEST-STACK`** | Language-agnostic test stack detection and execution. |
| **`CMP-069-LANGUAGE-AGNOSTIC-CODING-RULES`** | Language-agnostic Clean Code & complexity threshold enforcement. |
| **`CMP-073-EXECUTABLE-STRICT-CODING-RULES`** | Executable strict coding rules verification (`CC <= 10`, `MI >= 50`, `LOC/fn <= 40`). |
| **`CMP-074-POLYGLOT-LINTER-VERIFY-ALL`** | Polyglot linter integration inside `aisdlc verify all`. |
| **`CMP-075-POLYGLOT-CODING-RULES-ANTIBYPASS`** | Anti-bypass guardrails preventing suppressed or skipped linter/quality rules. |
| **`CMP-077-POLYGLOT-VERIFY-PARITY`** | Parity across polyglot verification adapters. |
| **`CMP-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS`** | Recursive monorepo SCA & toolchain discovery in `aisdlc doctor`. |

---

## 3. CI/CD Architecture and Quality Gate Pipelines

### 3.1 Hierarchical Branching Model

```text
TIER 1: main (Protected Production Baseline — PR + Release Gates required)
  ▲
  └── PR Release Gate (Tech Lead / Release Manager approval)
        │
TIER 2: release/vX.Y.Z (Protected Release Branch — STRICT_RELEASE Manuals & Gates)
  ▲
  └── PR Feature Gate (pnpm test + test:bdd + verify:all + typecheck)
        │
TIER 3: feat/<CHG-ID>-<slug> / task/<PARENT>/<TSK-ID>-<slug>
```

### 3.2 CI/CD Pipeline Flowchart

```mermaid
flowchart LR
    A["Push / PR"] --> B["pnpm install --frozen-lockfile"]
    B --> C["pnpm run build && typecheck"]
    C --> D["pnpm test && pnpm run test:bdd"]
    D --> E["pnpm run verify:all (12+ Gates)"]
    E --> F["verifyManuals({ strict: true }) (@aisdlc/core)"]
    F --> G["aisdlc verify mutation --ratchet"]
    G --> H["aisdlc report dashboard -o site/dashboard.html"]
    H --> I["Publish npm + GitHub Pages"]
```

### 3.3 Release Gate Contracts and Thresholds

| Quality Gate | CLI / Verification Command | Required Threshold | Failure Behavior |
| :--- | :--- | :--- | :--- |
| **Quality & AST** | `aisdlc verify quality` | `CC <= 10`, `MI >= 50`, `LOC/fn <= 40` | **Blocked** |
| **Schemas & PDaC** | `aisdlc verify schemas && aisdlc verify pdac` | 0 `PRODUCT001`–`081`, 0 `AISDLC001`–`008` | **Blocked** |
| **360° Traceability** | `aisdlc verify traceability` | 100% upstream/downstream citation integrity | **Blocked** |
| **Gherkin & BDD** | `aisdlc verify gherkin && aisdlc verify testing` | 100% `.feature` sync & `AISDLC005`/`006` green | **Blocked** |
| **Operational Manuals** | `verifyManuals({ strict: true })` | 100% `JRN-*`, `UC-*`, `CMP-*`, `SEC-ENC-*` | **Blocked** on `release/*` & `major` |
| **Security & Privacy** | `aisdlc verify security && aisdlc verify privacy` | 0 unapproved secrets/SAST/PII leaks | **Blocked** |
| **OSS Licenses** | `aisdlc verify licenses` | 0 forbidden copyleft/commercial licenses | **Blocked** |
| **Mutation Testing** | `aisdlc verify mutation --run --ratchet` | Score >= baseline ratchet (`AISDLC007`) | **Blocked** |
| **Architecture Verification (Gate 15)** | `aisdlc verify architecture --json` / MCP `verify_architecture` | 0 schema/frontmatter, `verification[]`, anchored `B6-R2` evidence, or fresh-disk `code-graph` `CMP-*` boundary violations (exit code `1` on failure, `0` on pass) | **Blocked** |

---

## 4. Production Operations, Release, and GitHub Pages Deployment

### 4.1 Living PR Synchronization (`UC-089`)

Before opening or updating a Pull Request, synchronize the Living PR body and evidence checklist:
```bash
node packages/cli/dist/index.js pr sync
```

### 4.2 GitHub Pages & Traceability Dashboard Publication

Regenerate the live traceability dashboard (including PDaC v0.3 `TERM`, `LC`, `SB`, `CON` nodes and the Operational Manuals tab):
```bash
node packages/cli/dist/index.js report dashboard -o site/dashboard.html
```
GitHub Pages deploys `site/index.html` and `site/dashboard.html` automatically from `main` via `.github/workflows/`.

### 4.3 Security, Privacy & Observability Controls

- **MCP Server Hardening (`CMP-MCP-SERVER`, `UC-047`, `UC-098`, `UC-099`)**: All file-system, graph, `verify_architecture`, and `verify_test_quality` queries enforce strict canonical `baseRoot` / explicit non-empty `allowedRoots` confinement (`resolveStrictConfinedRoot`), fixed sanitized rejection messages leaking zero raw host paths or internal `err.message` strings in responses or audit logs (`PRIV-REQ-098-01`, `PRIV-REQ-099-01`), prototype-pollution key rejection (`__proto__`, `constructor`, `prototype`), and bounded payload sizes (5 MiB max for `verification-evidence.json`, 2 MiB max per test file in Gate 16).
- **Observability (`CMP-OBSERVABILITY`, `UC-OBS-001`)**: Persistent telemetry sinks write to `OBS_STORAGE_PATH` (default `.observability/`) with automatic PII redaction (`[REDACTED]`) and deterministic shutdown `flush()`.
- **Git Hooks**: `pre-commit` blocks commits on `main`, `master`, and `release/*`; `prepare-commit-msg` injects `Task-ID`, `Parent-Ref`, `Author-Type`, `AI-Model`, and `AI-Reasoning-Effort` trailers.

---

## 5. Likely Errors Resolution and Troubleshooting (Runbooks)

### 5.1 Frequent Operational Incidents

#### Incident 1: Strict Manual Coverage Failure (`verifyManuals`)
- **Symptom**: `verifyManuals({ strict: true })` fails with `Uncovered Use Cases` or `Uncovered Components`.
- **Root Cause**: A new active `JRN-*`, `UC-*`, `CMP-*`, or `SEC-ENC-*` was added to the baseline without updating `manuals/man-user-aisdlc.md` or `manuals/man-prod-aisdlc.md`.
- **Mitigation**: Add the missing IDs to the corresponding manual frontmatter (`journeys-covered`, `use-cases-covered`, `components-covered`, `enclaves-involved`) and document the workflow/component in the manual body.

#### Incident 2: Stale Citation Digest (`PRODUCT061`) or Evidence Mismatch (`AISDLC006`)
- **Symptom**: `aisdlc verify pdac` reports `PRODUCT061` or `AISDLC006` (`verification-evidence revision does not match current Git HEAD`).
- **Root Cause**: Upstream specs changed without refreshing downstream SHA-256 digests, or `reports/verification-evidence.json` was generated on an older commit.
- **Mitigation**:
  ```bash
  pnpm run check:fix
  pnpm test && pnpm run test:bdd
  ```

#### Incident 3: Protected Branch Commit Blocked by Git Hook
- **Symptom**: `pre-commit` hook rejects commit on `main`, `master`, or `release/*`.
- **Root Cause**: Attempting direct modification on a protected branch.
- **Mitigation**: Create a dedicated working branch (`git checkout -b feat/<CHG-ID>-<slug>`) before committing.

#### Incident 4: Polyglot Mutation Tool Missing (`AISDLC007`)
- **Symptom**: `aisdlc verify mutation --run` reports missing `stryker`, `mutmut`, `cargo-mutants`, `gremlins`, or `pitest`.
- **Mitigation**: Run `aisdlc doctor` to see exact installation remediation commands for the detected language ecosystem.

#### Incident 5: Gate 15 Architecture Verification Failure (`aisdlc verify architecture`)
- **Symptom**: `aisdlc verify architecture` (or `aisdlc verify all` / MCP `verify_architecture`) exits with code `1` reporting `ARCH_VERIFICATION_*` or `CMP_BOUNDARY_*` violations, or `CODE_GRAPH_INDEX_TRUNCATED`.
- **Root Cause**: An instantiated architecture artifact under `architecture/`, `docs/architecture/`, or `specs/architecture/` lacks `verification[]`, uses legacy `type: adr`, references an unverified/spoofed test path, lacks fresh passing `reports/verification-evidence.json` (unanchored or matching `anchor: <check-id>`), or an executable `CMP-*` (`service|dll|function`) omits `architecture-boundaries` or has an unallowed/forbidden cross-component import in the fresh-disk `code-graph`.
- **Mitigation**: Follow `specs/architecture/ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS.md` Section 3.4, update `verification[]` / `architecture-boundaries`, re-run tests to refresh `reports/verification-evidence.json`, and re-verify with `pnpm run verify:schemas && pnpm run verify:architecture`.

#### Incident 6: Gate 16 Anti-Vacuous Test Quality Failure (`aisdlc verify test-quality`)
- **Symptom**: `aisdlc verify test-quality` (or `aisdlc verify all` / `aisdlc check` / MCP `verify_test_quality`) exits with code `1` reporting `TAUTOLOGICAL_ASSERTION`, `ASSERTIONLESS_TEST`, `SWALLOWED_EXCEPTION`, `TRIVIAL_EMPTY_TEST`, `NO_SUT_COUPLING_TEST`, `FILE_SIZE_LIMIT_EXCEEDED`, or `UNSAFE_TEST_PATH`.
- **Root Cause**: A test file contains constant-folded/self-comparison assertions, lacks genuine assertions, swallows exceptions in a non-`finally` `catch`/`except` block, has an empty body, never references the system under test, exceeds the 2 MiB file size cap, or resolves through a symlink/path outside canonical `repoRoot`.
- **Mitigation**: Replace vacuous test logic with genuine assertions against the SUT, assert expected error codes in `catch` blocks (or move cleanup to `finally`), remove symlinks outside `repoRoot`, and re-verify with `pnpm run verify:test-quality`.

#### Component Note: `CMP-095-OUTPUT-TOKEN-OPTIMIZATION`
- **Targeted Quality Verification**: `aisdlc verify quality --files <paths...>` runs workspace-confined AST analysis (`resolveTargetedQualityFiles`) on modified files only, while full CI `verify:all` continues to run unscoped workspace verification.

#### Component Note: `CMP-096-POLYGLOT-INDIRECT-COVERAGE`
- **Polyglot Line Merging & Visibility Gate**: Merges LCOV, Cobertura XML (recursive `.NET` `TestResults`), JaCoCo XML (linear comment-safe scanner), and Go coverprofile (bounded DoS caps) with `isSafeWithinRoot` confinement, exact `[line, endLine]` function bounds, and fail-closed `thresholds.test_enforcement.indirect_coverage_scope` (`'non-public'` default, `'all'`, `'none'`).

#### Component Note: `CMP-097-CODE-GRAPH-SEARCH-EFFECTIVENESS`
- **Bidirectional Code Graph, Razor Extractor & MCP Root Confinement**: Provides $O(N)$ C# multi-target namespace & same-namespace resolution, pure in-memory bidirectional `traverseKHop` (`both`/`in`/`out`) with compact projection (`projectCompactNode`), linear-time `.razor`/`.cshtml` extraction (`razor-extractor.ts`) with `.NET` build artifact exclusion, 5-tier target resolution, fixed-point prompt-injection sanitization, `<HOME>`-redacted `ERR_TARGET_NOT_FOUND` diagnostics, and priority MCP root resolution with UNC/null-byte/symlink FS-jail confinement.

### 5.2 Escalation Protocol

| Severity Level | Impact Criterion | SLA | Escalation Target |
| :--- | :--- | :---: | :--- |
| **SEV-1 (Critical)** | Security vulnerability, secret leak, or broken release gate bypass | 15 min | SecOps + Tech Lead (`ACT-TECH-LEAD`) |
| **SEV-2 (Major)** | Broken CI pipeline or `verify:all` regression on `main` | 1 hour | Maintainer / Release Manager |
| **SEV-3 (Minor)** | Documentation drift or non-blocking advisory warning | 4 hours | Assigned Engineer / AI Agent |

---

## 6. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **7.1.0** | 2027-01-01 | `agent-developer` | Updated Production & Operations Manual for AI-SDLC v7.1.0: documented Gate 16 (`aisdlc verify test-quality` / MCP `verify_test_quality`) operations, strict MCP root confinement (`PRIV-REQ-099-01`), 2 MiB file cap, and Incident 6 runbook. | CHG-099 (TSK-099-04) |
| **7.0.0** | 2026-12-30 | `agent-developer` | Updated Production & Operations Manual for AI-SDLC v7.0.0: added Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`) operational contract, exit codes, strict MCP root confinement, and Incident 5 runbook. | CHG-098 (TSK-098-06) |
| **6.0.0** | 2026-12-11 | `agent-developer` | Initial English Production & Operations Manual for AI-SDLC v6.0.0 covering all 30 active `CMP-*` components. | CHG-091 (TSK-091-01) |
