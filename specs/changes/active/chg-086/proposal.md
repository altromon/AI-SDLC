---
id: CHG-086
type: spec-change-proposal
title: "Blocking Mutation Testing Gate with Stryker (AISDLC007) and CI Ratchet"
status: draft
author: "agent-system-architect"
pdac-scope: cited
citations:
  - id: UC-086-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:f3fa7692d88689705f218b3633b6b44df466f9bb61ba51b008d279ef6e243239
    comment: Primary Use Case for CHG-086 (GitHub Issue #253)
  - id: BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
    digest: sha256:ccb92d91e25e0d4921a742e3594bf697ea9a21f5d39ee12043fbd53adddc2d46
    comment: Business rule governing blocking mutation ratchet, baseline preservation, fast local verify all, and license compliance
  - id: FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:9f5e055d8765b7f5bcf44182c069fd2158b9f6947dffb3e09b8b5cc1300ec680
    comment: Core mutation testing gate AISDLC007 and baseline ratchet engine
  - id: FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
    digest: sha256:43227f9e55894fd845fcb476710a4ea5265d8558490c14dab9056562ababb7ff
    comment: CLI verify mutation subcommand and conditional verify all integration
  - id: FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE
    digest: sha256:fb07910b584becec26c8cde60a523b75b0c44bae4d2a6fdd57d6b50222aa73a0
    comment: Stryker workspace configuration, license audit, and CI incremental cache workflow
  - id: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
    digest: sha256:b3001368dfebad4147fe18e23fff5777d71be2bede5a7b0ceeb161192637b5a0
    comment: Shell-free Stryker execution, workspace path confinement, and fail-closed mutation JSON validation
---

# Change Proposal: CHG-086 (GitHub Issue #253)

## 1. Motivation and Scope
Introduce a blocking Mutation Testing Quality Gate (`AISDLC007`) powered by Stryker (`@stryker-mutator/core` and `@stryker-mutator/vitest-runner`) across `packages/core`, `packages/cli`, and `packages/mcp`:
- **Deterministic Core Engine (`@aisdlc/core`)**: Parse Stryker mutation-testing-elements JSON reports safely (prototype-pollution-free, finite `[0, 100]` score bounds), compute overall and per-package mutation scores, enforce ratchet checks against `quality-baseline.json` and `thresholds.mutation_testing` in `quality-policy.yaml`, and preserve existing AST `violations` whenever `quality-baseline.json` is written or updated.
- **CLI Integration (`@aisdlc/cli`)**: Add `aisdlc verify mutation` (and root `pnpm run verify:mutation`) with full flag support (`--root`, `--policy`, `--baseline`, `--report`, `--config`, `--mutate`, `--incremental`, `--update-baseline`, `--ratchet`, `--run`, `--json`, `--format`) and integrate `AISDLC007` into `aisdlc verify all` whenever `reports/mutation/mutation.json` exists or `--with-mutation` is passed.
- **Security Hardening (`SEC-REQ-086-01`)**: Enforce shell-free process invocation (`spawnSync` / `execFileSync` with `shell: false`), strict allowlist validation for `--mutate` / `--config`, and `isSafeWithinRoot` / `realpathSync` / `lstatSync` workspace confinement for `--report` and `--baseline`.
- **CI & Workspace Configuration**: Configure `stryker.config.mjs` with `vitest` runner and incremental caching (`reports/mutation/stryker-incremental.json`), register initial mutation baseline in `quality-baseline.json`, and add a dedicated `mutation-testing` job to `.github/workflows/ci.yml` (`--incremental` + `actions/cache@v4` on PRs; full run on `push` to `main` / `release/*`).
- **Explicit Version Freeze Constraint**: **NO version bump** in root `package.json`, `packages/*/package.json`, or `.aisdlc.json`.

## 2. Evaluated External Dependencies (`license-policy.yaml`)
| Package | Dependency Scope | License | Policy Audit Status |
| :--- | :--- | :--- | :--- |
| `@stryker-mutator/core` | Root `devDependencies` | `Apache-2.0` | Pre-audited: 166/166 transitive packages compliant with `license-policy.yaml` (zero copyleft/commercial violations). |
| `@stryker-mutator/vitest-runner` | Root `devDependencies` | `Apache-2.0` | Pre-audited: 166/166 transitive packages compliant with `license-policy.yaml`; `THIRD_PARTY_NOTICES.md` regenerated via `aisdlc verify licenses --notices THIRD_PARTY_NOTICES.md`. |
