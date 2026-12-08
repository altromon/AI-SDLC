---
id: CHG-084-GHERKIN-SB-LC-COMPILER
type: spec-change-proposal
title: Gherkin SB/LC Compiler, Sneak Paths, Verification Evidence and Root BDD CI
status: draft
version: 1.0.0
schema-version: '1.0'
date: '2026-12-08'
author: agent-system-architect
handoff: HOF-CHG-084-GHERKIN-SB-LC-COMPILER
pdac-scope: cited
citations:
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:b737e1c65d08024de14a57276b92a8840ce5fba502b7cace1be85b5d1da1b5c1
  - id: BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
    digest: sha256:c112270d9fa246bdf723ac504f7e4c3f3ff3ffecea35e383d0294e005119ebe2
  - id: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
    digest: sha256:6494fa68a3f0f3f96da53ff7f5ccf2eadc494c6bf51b40468eff2b2b35992fc7
  - id: FR-084-01-SB-LC-GHERKIN-COMPILER
    digest: sha256:5ec84f09f898c160a172ddccbb9a958f835214ae2993248d282ba64adf4b67fd
  - id: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
    digest: sha256:9160b13dbdb931e8299a6ea3548ba80a21572f24d880562891a27037a5b2495b
  - id: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
    digest: sha256:949d7d3fb04cecb5e2dddeb1a4c1909f9c85691c9b372a955cdacbe78c84daa0
  - id: FR-084-04-ROOT-BDD-CI-WIRING
    digest: sha256:73d0237c5fdbf68c9a4953119518adb7c180d8589fd465fda6f268f862198f90
  - id: SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
    digest: sha256:778740827db2f138e03a48b87bc9718a769410358d2bdcd41da34d7629122167
  - id: SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
    digest: sha256:d081fc84615aefb21efbdb586a7243bca6d1c1cc9fd4ebf72516a4200fae727e
  - id: SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
    digest: sha256:d19c93257762e5546dbdc0d78f3c4d4c4e7ad144bf8fc31361d7e446cb5d8888
  - id: PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
    digest: sha256:8a37810d4668f764bac9cf9279490db15fc8a9a9aea5e70d72a9adc72d355db9
  - id: ADR-084-01-SB-LC-GHERKIN-COMPILER-AND-VERIFICATION-EVIDENCE
    digest: sha256:549ac239a3424457cb8320a7290e70b256edaffa5f80685e5b7a1fdae36d4cb6
---

# Change Proposal: CHG-084-GHERKIN-SB-LC-COMPILER

## 1. Motivation and Bounded Scope (`1 UC-* = 1 CHG-*`)
`CHG-084-GHERKIN-SB-LC-COMPILER` (`profile: major`, GitHub Issue `#251`) delivers `UC-084-GHERKIN-SB-LC-COMPILER` to close the gap between PDaC v0.3 product models and executable BDD verification across `CMP-CORE`, `CMP-083-PDAC-V03-ENGINE`, and `CMP-CLI`:

1. **Deterministic `SB-*` & Active `LC-*` Sneak-Path Gherkin Compiler with 5-Language Polyglot Scaffolding (`FR-084-01`, `SEC-REQ-084-01`, `PRIV-REQ-084-01`)**:
   - Upgrade `aisdlc gherkin extract` to compile PDaC `SB-*` (`structured-behaviour`) artifacts directly from `given[]`, `when`, `then[]`, `illustrates[]`, and `covers-transition` with `# language: en` or `# language: es` headers and byte-identical LF output, while preserving legacy fenced ```` ```gherkin ```` extraction for non-`SB`/`LC` specs.
   - Generate one `@<LC-ID> @invalid @sneak-path` `Scenario Outline` (`Esquema del escenario`) per `active` `LC-*` artifact containing the exact sorted complement `(non-terminal states × distinct triggers) \ declared transitions`.
   - Enforce Gherkin newline/pipe escaping, tag validation (`^@[A-Za-z0-9_-]+$`), `lstat` no-symlink output confinement (`CWE-22`/`CWE-59`), host-path/PII-free headers, and 5-language polyglot scaffolding alignment (`typescript`, `python`, `go`, `rust`, `csharp`) for `<state>`/`<trigger>` placeholders.
2. **Strict ReDoS-Safe `AISDLC005` Step Verification (`FR-084-02`, `SEC-REQ-084-01`, `PRIV-REQ-084-01`)**:
   - Upgrade `aisdlc verify gherkin` to expand `Scenario Outline` steps and verify step definitions across all 5 polyglot languages (`typescript`, `python`, `go`, `rust`, `csharp`), blocking any `undefined`, `ambiguous`, or `pending` step in non-ratcheted features with diagnostic `AISDLC005` and exit code `1` while rejecting catastrophic-backtracking regexes fail-closed (`CWE-1333`).
3. **Verification Evidence Emission & Freshness Gate (`FR-084-03`, `SEC-REQ-084-02`, `PRIV-REQ-084-01`)**:
   - Upgrade `bdd-runner.ts` to emit `reports/verification-evidence.json` conforming strictly to `schemas/product/verification-evidence.schema.json` (`pdac-verification-evidence/v1alpha1`) with real Git `HEAD` revision, RFC 0038 raw-LF SHA-256 citation digests, `lstat` no-symlink confinement, and zero PII/host paths.
   - Wire `aisdlc verify testing` to validate `reports/verification-evidence.json` fail-closed, blocking missing/stale/non-`passed` evidence with `AISDLC006` and schema/duplicate-ID/target-kind violations with `PRODUCT080`–`PRODUCT081`.
4. **Root + Example BDD CI Wiring (`FR-084-04`, `SEC-REQ-084-03`, `PRIV-REQ-084-01`)**:
   - Wire `tests/steps/**/*.spec.ts` in `vitest.config.ts`, author executable root BDD step runners covering `CHG-084` compiled features that emit fresh `reports/verification-evidence.json`, update root `package.json` `"test:bdd"` to run both `tests/steps` and `examples/sentinel-core/tests/steps` with fail-fast `&&`, and enforce `pnpm run test:bdd` strictly before `verify all` in `.github/workflows/ci.yml`.

## 2. Evaluated External Dependencies (`license-policy.yaml`)
- **Zero new runtime or development third-party dependencies are introduced**.
- Implementation reuses existing permissive dependencies (`ajv` MIT, `js-yaml` MIT, `picocolors` ISC, `vitest` MIT) and Node.js standard library modules (`node:crypto`, `node:fs`, `node:path`, `node:child_process`), 100% compliant with `license-policy.yaml`.
