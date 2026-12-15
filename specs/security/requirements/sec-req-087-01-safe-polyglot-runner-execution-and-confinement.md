---
id: SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
type: security-requirement
title: Closed Engine Allowlist, Shell-Free Polyglot Runner Dispatch, and Stack-Root/Report Path Confinement
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-087-01-POLYGLOT-RUNNER-INJECTION-AND-PATH-ESCAPE
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.3
  - OWASP-ASVS-V12.3
  - CWE-22-Path-Traversal
  - CWE-59-Improper-Link-Resolution
  - CWE-78-OS-Command-Injection
  - CWE-426-Untrusted-Search-Path
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@polyglot-mutation-runner-hardening'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
verification:
  - scenario-ref: SB-087-NOMINAL-ENGINE-OVERRIDE
  - scenario-ref: SB-087-FAIL-2-MISSING-ENGINE-TOOL
uses-terms:
  - TERM-087-MUTATION-ENGINE
---

<!--
citations:
  - id: ABUSE-087-01-POLYGLOT-RUNNER-INJECTION-AND-PATH-ESCAPE
    digest: sha256:e8c39077dd59a1defac6417872f2bb45ede86fe7c9eb5e07d4c1760dae8d34aa
  - id: UC-087-POLYGLOT-MUTATION-ENGINES
    digest: sha256:1d6d5101fbc4f6d661dcb83f7ab78d474f0ccf5cefbb7077319f5ca9e827c53f
  - id: FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
    digest: sha256:9c94b73ed50648a6ea537940fa81146e6c573c601f3f858e5602652b86cd2119
  - id: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
    digest: sha256:b3001368dfebad4147fe18e23fff5777d71be2bede5a7b0ceeb161192637b5a0
-->

# SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT: Closed Engine Allowlist, Shell-Free Polyglot Runner Dispatch, and Stack-Root/Report Path Confinement

## 1. Technical Control Statement
Extending `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT`, all polyglot engine selection, runner execution (`--run`), tool availability probing (`aisdlc doctor`), stack auto-detection, and per-engine report resolution paths in `@aisdlc/core` and `@aisdlc/cli` MUST enforce:
1. **Strict Closed Engine ID Allowlist & Static Executable Mapping (`CWE-78`, `CWE-426`)**:
   - The `--engine` option and internal engine registry MUST enforce a closed allowlist of exactly six canonical `TERM-087-MUTATION-ENGINE` IDs: `stryker-js`, `stryker-net`, `pitest`, `mutmut`, `cargo-mutants`, and `gremlins`. Any unknown value, empty string, path separator, or shell metacharacter MUST fail closed (`ENGINE-RESOLUTION -> GATE-BLOCKED`) with a non-zero exit code before any process spawn or filesystem access.
   - Each engine ID MUST map statically to a fixed executable name (`npx`/local Stryker binary, `dotnet`, `mvn`/`gradle`, `mutmut`, `cargo`, `gremlins`) and a static argument array; user-supplied strings MUST NEVER be interpolated into command lines or passed as raw flags to polyglot runners.
2. **Shell-Free Execution & Untrusted Search-Path Protection (`CWE-78`, `CWE-426`)**:
   - Every polyglot runner invocation (`--run`) and `aisdlc doctor` tool probe MUST use `spawnSync` / `execFileSync` with `shell: false` and explicit argument arrays (never `exec`, `execSync`, or shell wrappers).
   - Runner resolution MUST NOT execute relative binaries or workspace-local shims (such as `./mvn`, `./gradlew`, `./dotnet`, or working-directory `.cmd`/`.bat` files) unless explicitly pinned via a verified, non-writable tool path; on all platforms, tool availability probing MUST resolve from system `PATH` entries excluding `.` and relative workspace paths, failing closed (`GATE-BLOCKED`) when the tool is absent.
3. **Workspace Path Confinement for Auto-Detected Stack Roots and Per-Engine Reports (`CWE-22`, `CWE-59`)**:
   - Every auto-detected stack root directory, default engine report path, and explicit `--report <path>` MUST be validated with `isSafeWithinRoot` and canonical `realpathSync` / `lstatSync` checks against `repoRoot` before reading or setting `cwd` for a runner.
   - Any `..` traversal segment, symbolic link or Windows NTFS junction resolving outside `repoRoot`, or path targeting `.git/` MUST be rejected fail-closed (`GATE-BLOCKED`) before any filesystem read or subprocess spawn.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-087-01-POLYGLOT-RUNNER-INJECTION-AND-PATH-ESCAPE`, `UC-087-POLYGLOT-MUTATION-ENGINES`, `FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR`, `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT @security @mitigation @automated @regression
Feature: Closed Engine Allowlist, Shell-Free Polyglot Runner Dispatch, and Stack-Root Path Confinement
  As an AI-SDLC security engineer
  I want polyglot mutation engine selection, subprocess execution, and stack/report path resolution in gate AISDLC007 to reject injection, untrusted search paths, and symlink escapes fail-closed
  So that polyglot mutation testing cannot execute arbitrary binaries or access files outside the workspace

  @security @mitigation
  Scenario Outline: Untrusted --engine values with shell metacharacters or unknown binaries are rejected fail-closed
    Given a polyglot workspace invoking "aisdlc verify mutation --run" with "--engine" set to "<engine_payload>"
    When "@aisdlc/core" validates the engine ID against the closed six-engine allowlist
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code
    And no subprocess or shell is spawned

    Examples:
      | engine_payload      |
      | mutmut; whoami      |
      | $(id)               |
      | ./evil-runner       |
      | pitest --exec=sh    |
      | unknown-engine      |

  @security @mitigation
  Scenario Outline: Polyglot runner dispatch and doctor probes reject workspace-local PATH hijacking and enforce shell: false
    Given a polyglot workspace containing a planted executable shim for "<engine>" inside the repository root
    When "aisdlc verify mutation --run --engine <engine>" or "aisdlc doctor" resolves the engine binary
    Then the workspace-local shim is not executed and subprocess invocation strictly enforces "shell: false"
    And if no legitimate system binary exists, gate "AISDLC007" fails closed with "GATE-BLOCKED"

    Examples:
      | engine        |
      | stryker-net   |
      | pitest        |
      | mutmut        |
      | cargo-mutants |
      | gremlins      |

  @security @mitigation
  Scenario Outline: Path traversal, symlink escape, or .git access on stack roots and per-engine reports is blocked fail-closed
    Given a polyglot workspace with a confined repository root
    When gate "AISDLC007" resolves engine "<engine>" report or stack path "<unsafe_path>"
    Then "isSafeWithinRoot" and "realpathSync" confinement rejects the path fail-closed with "GATE-BLOCKED"
    And no file outside the repository root or inside ".git/" is read or passed as runner cwd

    Examples:
      | engine        | unsafe_path                           |
      | pitest        | ../../etc/passwd                      |
      | pitest        | target/pit-reports/symlink-out.xml    |
      | cargo-mutants | .git/config                           |
      | gremlins      | ../outside/gremlins-report.json       |
      | mutmut        | symlinked-python-root/mutmut.json     |
```
