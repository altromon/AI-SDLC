---
id: FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE
type: functional-requirement
title: Stryker Workspace Configuration, Transitive License Compliance, and CI Incremental Cache Workflow
status: draft
derived-from:
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
verification:
  - scenario-ref: SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE
  - scenario-ref: SB-086-FAIL-3-LICENSE-VIOLATION-OR-BASELINE-WRITE-ERROR
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
  - TERM-086-INCREMENTAL-MUTATION-CACHE
---


## Requirement

1. **Stryker Configuration Across Monorepo Packages**:
   - The repository MUST configure Stryker (`@stryker-mutator/core` and `@stryker-mutator/vitest-runner`) to mutate production TypeScript sources across `packages/core`, `packages/cli`, and `packages/mcp`, emitting a canonical JSON report and supporting `TERM-086-INCREMENTAL-MUTATION-CACHE`.
2. **Transitive License Audit & Attribution**:
   - All direct and transitive dependencies introduced by Stryker MUST pass `aisdlc verify licenses` against `license-policy.yaml` with zero policy violations.
   - `THIRD_PARTY_NOTICES.md` MUST be updated to reflect the newly added Stryker dependencies and their SPDX licenses.
3. **CI Workflow Integration (`.github/workflows/ci.yml`)**:
   - `.github/workflows/ci.yml` MUST execute blocking gate `AISDLC007` using `--incremental` backed by cached `TERM-086-INCREMENTAL-MUTATION-CACHE` on pull requests.
   - `.github/workflows/ci.yml` MUST execute a full (non-incremental) mutation testing run on `main` and `release/*` branches to guarantee complete mutation coverage on protected branches.

## Rationale

Standardizing Stryker configuration across all three monorepo packages, verifying transitive SPDX compliance, and pairing incremental PR caching with full protected-branch runs makes mutation testing practical and compliant in continuous integration.
