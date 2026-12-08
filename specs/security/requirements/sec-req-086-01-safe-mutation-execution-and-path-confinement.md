---
id: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
type: security-requirement
title: Shell-Free Stryker Execution, Workspace Path Confinement, and Fail-Closed Mutation Report Validation
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-086-01-MUTATION-CLI-INJECTION-AND-PATH-TRAVERSAL
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.3
  - OWASP-ASVS-V12.3
  - CWE-20-Improper-Input-Validation
  - CWE-22-Path-Traversal
  - CWE-59-Improper-Link-Resolution
  - CWE-78-OS-Command-Injection
  - CWE-1321-Prototype-Pollution
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@mutation-testing-hardening'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - LC-086-MUTATION-GATE-LIFECYCLE
verification:
  - scenario-ref: SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE
  - scenario-ref: SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007
  - scenario-ref: SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT
  - scenario-ref: SB-086-FAIL-3-LICENSE-VIOLATION-OR-BASELINE-WRITE-ERROR
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
  - TERM-086-INCREMENTAL-MUTATION-CACHE
---

<!--
citations:
  - id: ABUSE-086-01-MUTATION-CLI-INJECTION-AND-PATH-TRAVERSAL
    digest: sha256:dff71657c587a3a7a49ea4589519a419d11cab6f2f2fa28b3573db06cb089208
  - id: UC-086-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:f3fa7692d88689705f218b3633b6b44df466f9bb61ba51b008d279ef6e243239
  - id: FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:9f5e055d8765b7f5bcf44182c069fd2158b9f6947dffb3e09b8b5cc1300ec680
  - id: FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
    digest: sha256:43227f9e55894fd845fcb476710a4ea5265d8558490c14dab9056562ababb7ff
-->

# SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT: Shell-Free Stryker Execution, Workspace Path Confinement, and Fail-Closed Mutation Report Validation

## 1. Technical Control Statement
All Stryker execution, report loading, baseline persistence, and score comparison paths in `@aisdlc/core` and `@aisdlc/cli` for gate `AISDLC007` MUST enforce shell-free process invocation, strict workspace path confinement, and fail-closed JSON validation:
1. **Shell-Free Stryker Invocation & Strict `--mutate` / `--config` Validation (`CWE-78`)**:
   - `@aisdlc/cli` and `@aisdlc/core` MUST spawn Stryker exclusively using `execFileSync` or `spawnSync` with explicit argument arrays and `shell: false` (never `execSync`, `exec`, or interpolated command strings).
   - Any `--mutate <glob>` value MUST be validated against an allowlist pattern permitting safe workspace-relative glob syntax (`[A-Za-z0-9_./*?,!{}\-]+`), rejecting empty values, NUL bytes, control characters, shell metacharacters (`;`, `&`, `|`, `` ` ``, `$`, `(`, `)`, `<`, `>`, quotes, backslashes), leading `-` flag injection, and `..` path traversal segments. Any `--config <path>` value (when supported) MUST be confined within `repoRoot` using the same canonical confinement guard before execution.
2. **Workspace Path Confinement for `--report` and `--baseline` (`CWE-22`, `CWE-59`)**:
   - Before reading `--report <path>` or reading/writing `--baseline <path>` (including `--update-baseline`), `@aisdlc/core` MUST resolve and verify the target path (and its nearest existing parent directory for writes) with `isSafeWithinRoot` and canonical `realpathSync` / `lstatSync` checks against `repoRoot`.
   - Any path containing `..` escapes, symbolic links or Windows NTFS junctions resolving outside `repoRoot`, or targeting `.git/` MUST be rejected fail-closed (`GATE-BLOCKED`) before any filesystem read or write occurs.
3. **Fail-Closed Stryker JSON Report Validation & Prototype-Pollution Defense (`CWE-20`, `CWE-1321`)**:
   - Parsing Stryker mutation JSON reports and `quality-baseline.json` MUST use safe plain-object traversal (`Object.hasOwn` / `Object.create(null)` or explicit rejection of `__proto__`, `constructor`, and `prototype` keys) so untrusted keys cannot pollute `Object.prototype` or corrupt existing AST violation records.
   - Both the computed aggregate mutation score and the registered `TERM-086-MUTATION-SCORE-BASELINE` MUST be validated as finite numbers within `[0, 100]` (`typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100`). Any missing `files` map, malformed mutant record, `NaN`, `Infinity`, `-Infinity`, or out-of-range score MUST fail closed (`REPORT-PENDING -> GATE-BLOCKED` or `EVALUATING -> GATE-BLOCKED`) and MUST never pass `ratchet_mode: true` or overwrite `quality-baseline.json`.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-086-01-MUTATION-CLI-INJECTION-AND-PATH-TRAVERSAL`, `UC-086-MUTATION-TESTING-GATE-AND-RATCHET`, `FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET`, `FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT @security @mitigation @automated @regression
Feature: Shell-Free Stryker Execution, Path Confinement, and Fail-Closed Mutation Report Validation
  As an AI-SDLC security engineer
  I want Stryker execution, report/baseline path resolution, and mutation JSON parsing in gate AISDLC007 to reject injection, traversal, and malformed score payloads fail-closed
  So that mutation testing cannot execute arbitrary commands, access files outside the workspace, or bypass the baseline ratchet

  @security @mitigation
  Scenario Outline: Crafted --mutate or --config arguments with shell metacharacters or flag injection are rejected fail-closed
    Given a workspace invoking "aisdlc verify mutation" with untrusted "<flag>" value "<payload>"
    When the CLI validates arguments before invoking Stryker with "shell: false"
    Then the command fails closed with "GATE-BLOCKED" and a non-zero exit code
    And no child shell process is spawned

    Examples:
      | flag     | payload                                |
      | --mutate | packages/core/src/**/*.ts; rm -rf /    |
      | --mutate | $(whoami)                              |
      | --mutate | --exec=malicious                       |
      | --mutate | ../../outside/**/*.ts                  |
      | --config | ../../outside/stryker.config.mjs       |

  @security @mitigation
  Scenario Outline: Path traversal or symlink escape via --report or --baseline is blocked before filesystem access
    Given a workspace with a confined repository root
    When "aisdlc verify mutation" is invoked with "<flag>" targeting "<unsafe_path>"
    Then "isSafeWithinRoot" and "realpathSync" confinement rejects the path fail-closed with "GATE-BLOCKED"
    And no file outside the repository root or inside ".git/" is read or modified

    Examples:
      | flag       | unsafe_path                    |
      | --report   | ../../etc/passwd               |
      | --report   | reports/symlink-outside.json   |
      | --baseline | ../../outside-baseline.json    |
      | --baseline | .git/hooks/pre-commit          |

  @security @mitigation
  Scenario Outline: Malformed mutation report JSON with prototype pollution keys or non-finite scores fails closed
    Given a Stryker mutation JSON report containing "<malformed_payload>"
    When "@aisdlc/core" evaluates gate "AISDLC007" with "ratchet_mode: true"
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code
    And "Object.prototype" remains unpolluted and "quality-baseline.json" is not overwritten

    Examples:
      | malformed_payload                                                              |
      | {"__proto__":{"polluted":true},"files":{}}                                     |
      | {"files":{"src/a.ts":{"mutants":[{"status":"Unknown"}]}}}                      |
      | {"files":{},"mutationScore":null}                                              |
      | non-finite NaN or Infinity score outside [0, 100]                              |
```
