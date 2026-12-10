---
id: CHG-087
type: spec-change-proposal
title: "Polyglot Mutation Testing Engines for Gate AISDLC007"
status: draft
author: "agent-system-architect"
pdac-scope: cited
citations:
  - id: UC-087-POLYGLOT-MUTATION-ENGINES
    digest: sha256:1d6d5101fbc4f6d661dcb83f7ab78d474f0ccf5cefbb7077319f5ca9e827c53f
    comment: Primary Use Case for CHG-087 (GitHub Issue #263)
  - id: BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
    digest: sha256:a1932f7703c3eda0ee3cd2a1166b99818b998d9692bda4479eca26b9f37e4e9a
    comment: Business rule governing engine selection, per-engine ratchet, fail-closed execution, deterministic normalization, and CHG-086 backward compatibility
  - id: FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
    digest: sha256:5dafbe4810837d13320a29cd734d5d758e5cccd023a796f508f57a47d6fc8532
    comment: Deterministic 6-engine report normalizers and per-engine mutation.engines.<engine> ratchet
  - id: FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
    digest: sha256:9c94b73ed50648a6ea537940fa81146e6c573c601f3f858e5602652b86cd2119
    comment: Stack auto-detection, --engine override, shell-free execution, and aisdlc doctor availability reporting
  - id: SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
    digest: sha256:f852851a3a5d132929f42ea1ff1dd1a93bedb417559aab3f93bcd76de1c76635
    comment: Closed 6-engine allowlist, shell-free trusted-PATH dispatch, and stack-root/report workspace confinement
  - id: SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
    digest: sha256:67f7cd4d5ac0e7c88453c4ec770ff6c64c6345d3249c29fa95b1892f605c894f
    comment: Zero-dependency XXE-free PITest XML parsing, prototype-safe JSON normalizers, and finite per-engine baseline validation
---

# Change Proposal: CHG-087 (GitHub Issue #263)

## 1. Motivation and Scope
Extend the blocking Mutation Testing Quality Gate (`AISDLC007`, introduced for StrykerJS in `CHG-086`) with a polyglot engine orchestrator, deterministic report normalizers, per-engine baseline ratchet, and `aisdlc doctor` tool availability diagnostics across six canonical `TERM-087-MUTATION-ENGINE` stacks:
- **Deterministic Polyglot Report Normalizers (`@aisdlc/core`)**: Normalize native mutation reports for `stryker-js` (Mutation Testing Elements JSON), `stryker-net` (Mutation Testing Elements JSON), `pitest` (zero-dependency XXE-free `mutations.xml` parser), `mutmut` (JSON/CLI results), `cargo-mutants` (`outcomes.json`), and `gremlins` (JSON) into the canonical `MutationReportSummary` with identical score formula `score = (killed + timeout) / (killed + timeout + survived + noCoverage) * 100`, finite non-negative integer counts, and fail-closed diagnostics on missing, malformed, zero-mutant, or out-of-range reports.
- **Per-Engine Ratchet & Backward Compatibility (`@aisdlc/core`)**: Store and ratchet each engine independently under `mutation.engines.<engine>` in `quality-baseline.json` (never averaging scores across stacks), blocking `AISDLC007` if ANY evaluated engine regresses below its own baseline or below `min_mutation_score`, preserving AST `violations[]` and non-evaluated sibling engine entries on `--update-baseline`, and keeping legacy CHG-086 top-level `mutation` blocks fully compatible as the `stryker-js` baseline.
- **Auto-Detection, `--engine` Override & Safe Execution (`@aisdlc/core`, `@aisdlc/cli`)**: Auto-detect workspace stacks via shallow, workspace-confined, symlink-safe marker scanning; run all detected engines when `--engine` is omitted or restrict execution to a single validated engine when `--engine <id>` is supplied; fail closed when no stack is detected under `--run` without `--engine`; execute every runner strictly with `shell: false` against trusted system `PATH` binaries (rejecting workspace-local shims and `.cmd`/`.bat` wrappers on Windows per `SEC-REQ-087-01`); and surface per-stack mutation tool availability as non-blocking warnings with matching install remediations in `aisdlc doctor`.
- **Explicit Version Freeze Constraint**: **NO version bump** in root `package.json`, `packages/*/package.json`, or `.aisdlc.json`.

## 2. Evaluated External Dependencies (`license-policy.yaml`)
| Package / Tool | Scope | License | Policy Audit Status |
| :--- | :--- | :--- | :--- |
| *(None — Zero new npm dependencies)* | `@aisdlc/core`, `@aisdlc/cli` | N/A | Compliant (`0` new runtime or dev packages; PITest XML parsing is implemented with a bounded, zero-dependency XXE-free parser). |
| External host mutation CLIs (`dotnet-stryker`, `mvn`/`gradle` PITest, `mutmut`, `cargo-mutants`, `gremlins`) | Host-installed optional developer/CI binaries | Host-managed | Not bundled or distributed in `package.json`; absent binaries fail closed during `--run` and warn in `aisdlc doctor`. Tests validate all normalizers from deterministic report fixtures without requiring any local tool installation. |
