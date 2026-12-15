# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-086-01-safe-mutation-execution-and-path-confinement.md
# ID Requerimiento: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
