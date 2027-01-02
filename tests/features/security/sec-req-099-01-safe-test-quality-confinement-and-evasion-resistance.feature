# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-099-01-safe-test-quality-confinement-and-evasion-resistance.md
# ID Requerimiento: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
