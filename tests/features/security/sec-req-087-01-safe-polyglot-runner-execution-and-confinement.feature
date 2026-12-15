# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-087-01-safe-polyglot-runner-execution-and-confinement.md
# ID Requerimiento: SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
