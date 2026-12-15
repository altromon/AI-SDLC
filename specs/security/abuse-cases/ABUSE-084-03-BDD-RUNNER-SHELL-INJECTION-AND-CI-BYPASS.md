---
id: ABUSE-084-03-BDD-RUNNER-SHELL-INJECTION-AND-CI-BYPASS
type: abuse-case
title: BDD Runner Shell Command Injection and CI Root-Suite Gate Bypass
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-ROGUE-AGENT
targets-use-case: UC-084-GHERKIN-SB-LC-COMPILER
stride-category: elevation-of-privilege
mitigated-by:
  - SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
asvs-controls:
  - V5.3 Output Encoding and Injection Prevention
  - V14.1 Build and Deploy Integrity
  - V14.2 Dependency and Pipeline Hardening
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:1bef183a274d522ab3833b9a721480cda1eeeebf2560841c00df73997c477b21
  - id: BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
    digest: sha256:c112270d9fa246bdf723ac504f7e4c3f3ff3ffecea35e383d0294e005119ebe2
  - id: ACT-THREAT-ROGUE-AGENT
    digest: sha256:08719a09f2b35237b171efd150b1cbd40c3764e0ba41b70c796db314154b47a0
-->

# ABUSE-084-03-BDD-RUNNER-SHELL-INJECTION-AND-CI-BYPASS: BDD Runner Shell Command Injection and CI Root-Suite Gate Bypass

## 1. Attack Vector and Exploitation Mechanics
An adversary or compromised agent (`ACT-THREAT-ROGUE-AGENT`) exploits BDD test orchestration (`bdd-runner.ts`, `package.json` `test:bdd`, polyglot scaffold/verify execution, and `.github/workflows/ci.yml`):
1. **OS Command / Argument Injection in Polyglot & BDD Execution (`CWE-78`, `CWE-88`)**: Crafting `.feature` filenames, step paths, or language arguments containing shell metacharacters (`;`, `&&`, `|`, `` ` ``, `$()`, `%COMSPEC%`) that execute arbitrary OS commands when `bdd-runner.ts` or CLI wrappers spawn child processes with `shell: true` or string-interpolated command templates.
2. **CI Gate Ordering Subversion & Silent Root-Suite Failure Masking (`CWE-693`, `CWE-284`)**: Configuring `test:bdd` to run only `examples/sentinel-core` while omitting root `tests/steps/`, swallowing non-zero exit codes (e.g., via `;` instead of `&&` or `continue-on-error: true`), or running `verify:testing` / `verify:all` before `pnpm run test:bdd` in `.github/workflows/ci.yml` so broken root BDD tests never block pull request merges.

## 2. Attack Preconditions
- `bdd-runner.ts`, CLI wrappers, or polyglot runners invoke subprocesses via `exec` / `spawn(..., { shell: true })` with unvalidated paths or language tokens.
- Root `package.json` `test:bdd` or `.github/workflows/ci.yml` masks exit codes, omits root `tests/steps/`, or runs verification gates out of order.

## 3. Potential Impact
- Arbitrary command execution in developer workstations and GitHub Actions CI runners, potentially exposing CI tokens or tampering with build outputs.
- Failing root repository BDD tests silently pass CI, allowing non-compliant code to merge into protected branches.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-084-GHERKIN-SB-LC-COMPILER`, `BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT`, `ACT-THREAT-ROGUE-AGENT`.
