---
id: SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
type: security-requirement
title: Shell-Free BDD Subprocess Execution and Non-Bypassable Root BDD CI Gate Ordering
status: active
version: 0.1.0
schema-version: '1.0'
security-domain: authorization
mitigates-abuse-case:
  - ABUSE-084-03-BDD-RUNNER-SHELL-INJECTION-AND-CI-BYPASS
compliance-references:
  - OWASP-ASVS-V5.3
  - OWASP-ASVS-V14.1
  - OWASP-ASVS-V14.2
  - CWE-78-OS-Command-Injection
  - CWE-88-Argument-Injection
  - CWE-693-Protection-Mechanism-Failure
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@ci-supply-chain-safety'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-084-GHERKIN-SB-LC-COMPILER
verification:
  - scenario-ref: SB-084-EMIT-VERIFICATION-EVIDENCE
  - scenario-ref: SB-084-FAIL-4-ROOT-BDD-MISSING-EVIDENCE
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
---

<!--
citations:
  - id: ABUSE-084-03-BDD-RUNNER-SHELL-INJECTION-AND-CI-BYPASS
    digest: sha256:16b428484201bc688254f9e9ea8c6b51c809e22094c6fb3847206dff22304ad1
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:1bef183a274d522ab3833b9a721480cda1eeeebf2560841c00df73997c477b21
  - id: FR-084-04-ROOT-BDD-CI-WIRING
    digest: sha256:1c212127d14072a1824d783e61cc3e5959e78a5c835c258e8319caa1e8044ca2
-->

# SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY: Shell-Free BDD Subprocess Execution and Non-Bypassable Root BDD CI Gate Ordering

## 1. Technical Control Statement
BDD test execution (`bdd-runner.ts`, `package.json` `test:bdd`, polyglot step runners, and `.github/workflows/ci.yml`) MUST enforce shell-injection immunity and strict CI gate integrity:
1. **Zero Shell Invocation & Allowlisted Arguments (`CWE-78`, `CWE-88`)**: Any programmatic subprocess invocation in `bdd-runner.ts`, CLI BDD wrappers, or polyglot runners MUST use argument arrays (`execFileSync` / `spawnSync` with `shell: false`) rather than string-interpolated shell commands, validate polyglot language selectors strictly against the closed allowlist (`typescript`, `python`, `go`, `rust`, `csharp`), and reject feature/step paths containing control characters or escaping `repoRoot`.
2. **Non-Bypassable Root + Example Execution & Exit-Code Propagation (`CWE-693`)**: Root `package.json` `test:bdd` MUST execute BOTH the root `tests/steps/` suite AND `examples/sentinel-core/tests/steps` chained with strict fail-fast semantics (`&&`), propagating any non-zero exit code without `|| true` or silent error suppression.
3. **Mandatory Pre-Gate CI Ordering (`.github/workflows/ci.yml`)**: `.github/workflows/ci.yml` MUST invoke `pnpm run test:bdd` BEFORE `verify:testing` / `verify:all` without `continue-on-error: true`, guaranteeing that CI validates freshly emitted `reports/verification-evidence.json` from the current commit rather than stale or missing evidence.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-084-03-BDD-RUNNER-SHELL-INJECTION-AND-CI-BYPASS`, `UC-084-GHERKIN-SB-LC-COMPILER`, `FR-084-04-ROOT-BDD-CI-WIRING`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY @security @mitigation @automated @regression
Feature: Shell-Free BDD Subprocess Execution and Non-Bypassable Root BDD CI Gate Ordering
  As a security engineer governing AI-SDLC
  I want BDD runners to avoid shell command interpolation and CI to execute root and example BDD suites strictly before verification gates
  So that crafted paths cannot inject OS commands and failing root BDD tests cannot bypass CI

  @security @mitigation @invalid
  Scenario: Crafted feature path or language token with shell metacharacters cannot execute OS commands
    Given a feature path or language argument containing shell metacharacters such as "; echo pwned" or "$(id)"
    When the BDD runner or polyglot CLI validates and dispatches execution
    Then the argument is rejected fail-closed or passed without shell interpretation
    And no injected shell command is executed

  @security @mitigation @invalid
  Scenario: Failing root tests/steps suite propagates non-zero exit status and blocks CI before merge
    Given a failing assertion in root "tests/steps/" while "examples/sentinel-core" passes
    When "pnpm run test:bdd" executes in local or CI workflow
    Then "pnpm run test:bdd" exits with non-zero status
    And ".github/workflows/ci.yml" fails the job without executing "continue-on-error" bypasses
```
