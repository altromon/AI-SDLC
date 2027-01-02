---
id: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
type: security-requirement
title: Workspace Path Confinement, Bounded Pure-Static Polyglot Analysis, and Test-Theater Evasion Resistance
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-099-01-TEST-QUALITY-PATH-ESCAPE-DOS-AND-EVASION
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.2
  - OWASP-ASVS-V5.5
  - OWASP-ASVS-V12.3
  - CWE-22-Path-Traversal
  - CWE-59-Improper-Link-Resolution
  - CWE-94-Code-Injection
  - CWE-400-Uncontrolled-Resource-Consumption
  - CWE-693-Protection-Mechanism-Failure
  - CWE-1333-Inefficient-Regular-Expression-Complexity
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@test-quality-hardening'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-099-AST-ANTI-VACUOUS-TEST-GATE
  - LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE
verification:
  - scenario-ref: SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION
  - scenario-ref: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
uses-terms:
  - TERM-099-AST-ANTI-VACUOUS-TEST-GATE
---

<!--
citations:
  - id: ABUSE-099-01-TEST-QUALITY-PATH-ESCAPE-DOS-AND-EVASION
    digest: sha256:caaf1097c3c853fdbb79b44fa524b37bee2efb168ecc0deb312bee8544766985
  - id: UC-099-AST-ANTI-VACUOUS-TEST-GATE
    digest: sha256:e0e02916ae0e48ec82d1393debc3d82e20e7f7f73469d495c7387e901612ae2b
  - id: LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE
    digest: sha256:dddf82e4d7325669795215f23b8c1cb8016647dbf575021ad732bfbffc31e792
  - id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
    digest: sha256:57b79047e32c1cb0df733ed022ed5290fbe94db96fea5a658f00039a56a059f2
-->

# SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE: Workspace Path Confinement, Bounded Pure-Static Polyglot Analysis, and Test-Theater Evasion Resistance

## 1. Technical Control Statement
Dedicated Quality Gate 16 (`aisdlc verify test-quality` / `pnpm run verify:test-quality` / MCP `verify_test_quality`, and its orchestration inside `aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })` in `composite-gates.ts`) MUST enforce fail-closed path confinement, bounded pure-static polyglot analysis, and evasion-resistant composite verification:
1. **Workspace Path Confinement, Symlink Escape Defense, and Strict MCP Root Confinement (`CWE-22`, `CWE-59`)**:
   - Test file discovery across all 6 language ecosystems MUST verify every candidate path against canonical `repoRoot` using all-ancestor `fs.lstatSync` no-symlink checks, post-`fs.realpathSync` `.git/` denylist enforcement, and Windows case-insensitive drive-letter normalization before reading any file. Symlinks, NTFS junctions, `.git/` paths, or paths resolving outside `repoRoot` MUST never be read.
   - MCP tool `verify_test_quality` MUST enforce `resolveStrictConfinedRoot` (`strictConfinement: true`), rejecting external or `..`-traversal `root` inputs fail-closed even when `allowExternalRoots` is unset.
2. **Bounded Linear-Time Pure-Static Analysis & Zero Code Execution (`CWE-400`, `CWE-1333`, `CWE-94`)**:
   - Gate 16 MUST operate strictly via pure static analysis (`ts-morph` AST parsing for TypeScript/JavaScript and deterministic comment-/string-stripped structural scanners for Python, Go, Rust, C#, and Java) and MUST NEVER `eval`, dynamically `import()`, require, compile-and-run, or execute untrusted test files.
   - Each discovered test file MUST enforce a strict per-file byte cap (`<= 2 MiB`) before parsing/scanning, and all 6 language scanners MUST use bounded linear-time scanning free of catastrophic regex backtracking (ReDoS).
3. **Test-Theater Evasion Resistance & Mandatory Composite Enforcement (`CWE-693`)**:
   - Gate 16 MUST detect and fail closed (`LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE -> TQV-FAILED`) on inline evasion attempts including local immutable-literal constant-folded tautologies (`const ok = true; expect(ok).toBe(true)`), self-comparisons (`expect(x).toBe(x)`), empty or comment-only `catch {}` blocks, and `expect(true).toBe(true)` hidden after a dummy statement.
   - Gate 16 MUST be deterministically enforced across all 3 composite runners (`aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })` in `composite-gates.ts`) with zero silent opt-out or bypass.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-099-01-TEST-QUALITY-PATH-ESCAPE-DOS-AND-EVASION`, `UC-099-AST-ANTI-VACUOUS-TEST-GATE`, `LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE`, `FR-099-AST-ANTI-VACUOUS-TEST-GATE-001`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE @security @mitigation @automated @regression
Feature: Workspace Path Confinement, Bounded Pure-Static Polyglot Analysis, and Test-Theater Evasion Resistance
  As an AI-SDLC security engineer
  I want Gate 16 (aisdlc verify test-quality / MCP verify_test_quality) to reject path/symlink escapes, unconfined MCP roots, oversized or ReDoS payloads, code execution, and inline or composite test-theater evasions fail-closed
  So that untrusted test files or MCP parameters cannot read host files, stall verification, execute arbitrary code, or bypass anti-vacuous test enforcement

  @security @mitigation @invalid
  Scenario Outline: Symlink escape, .git target, or external/traversal MCP root is blocked fail-closed
    Given a repository with a confined root containing an unsafe test path or MCP request "<unsafe_input>" in "<surface>"
    When Gate 16 ("aisdlc verify test-quality" or MCP "verify_test_quality") executes
    Then no file outside canonical "repoRoot" or inside ".git/" is read
    And unsafe MCP "root" parameters are rejected fail-closed by "resolveStrictConfinedRoot" even when "allowExternalRoots" is unset

    Examples:
      | surface                        | unsafe_input                        |
      | test-discovery.symlink         | tests/symlink-outside.test.ts       |
      | test-discovery.ancestor-link   | tests/linked-dir/escape.test.ts     |
      | test-discovery.git-denylist    | .git/hooks/fake.test.ts             |
      | mcp.verify_test_quality.root   | ../../outside-workspace             |
      | mcp.verify_test_quality.root   | /etc                                |

  @security @mitigation @invalid
  Scenario Outline: Oversized files, ReDoS patterns, and executable test payloads stay bounded and never execute
    Given a repository containing a crafted polyglot test file exercising "<resource_vector>"
    When Gate 16 ("aisdlc verify test-quality" or MCP "verify_test_quality") statically analyzes the repository
    Then analysis completes in bounded linear time without executing or importing any test file
    And files exceeding the 2 MiB cap fail closed or are rejected safely without memory exhaustion

    Examples:
      | resource_vector                                                              |
      | test file exceeding 2 MiB per-file byte cap                                  |
      | pathological repeated comments and nested quotes across 6 language scanners  |
      | top-level side-effect payload attempting file write on import or eval        |

  @security @mitigation @invalid
  Scenario Outline: Inline test-theater evasions fail closed standalone and across all 3 composite runners
    Given a repository containing a test case with evasion payload "<evasion_vector>"
    When Gate 16 executes via "aisdlc verify test-quality", "aisdlc verify all", "aisdlc check", or MCP "verify" with profile "full"
    Then verification fails closed and transitions "LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE" to "TQV-FAILED"

    Examples:
      | evasion_vector                                                               |
      | const ok = true; expect(ok).toBe(true)                                       |
      | self-comparison expect(result).toBe(result)                                  |
      | empty catch {} swallowing assertion failure                                  |
      | dummy statement followed by expect(true).toBe(true)                          |
```
