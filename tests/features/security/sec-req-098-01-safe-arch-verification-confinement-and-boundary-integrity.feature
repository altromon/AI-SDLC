# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-098-01-safe-arch-verification-confinement-and-boundary-integrity.md
# ID Requerimiento: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY @security @mitigation @automated @regression
Feature: Workspace Path Confinement, ReDoS-Safe Boundary Glob Evaluation, and Fail-Closed Architecture Gate Integrity
  As an AI-SDLC security engineer
  I want architecture verification coverage and code-graph component boundary checks to reject path escapes, catastrophic glob patterns, malformed YAML, and spoofed rationales fail-closed
  So that untrusted arc42 artifacts cannot read host files, stall verification, or bypass architecture compliance gates

  @security @mitigation @invalid
  Scenario Outline: Path traversal, symlink escape, or .git target in verified-by-tests or architecture-boundaries fails closed
    Given a repository with a confined root containing an arc42 artifact declaring unsafe path or glob "<unsafe_value>" in "<field>"
    When "aisdlc verify schemas", "aisdlc verify testing", or "aisdlc verify traceability" executes
    Then the gate rejects the unsafe path fail-closed and transitions "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" to "AVC-FAILED"
    And no file outside the repository root or inside ".git/" is read

    Examples:
      | field                                | unsafe_value                         |
      | verification[].verified-by-tests     | ../../etc/passwd                     |
      | verification[].verified-by-tests     | tests/symlink-outside.spec.ts        |
      | architecture-boundaries.source-paths | ../outside/**/*.ts                   |
      | architecture-boundaries.source-paths | .git/**                              |
      | architecture-boundaries.source-paths | /etc/hosts                           |

  @security @mitigation @invalid
  Scenario Outline: Pathological or oversized architecture-boundaries glob patterns are rejected in bounded time
    Given a "CMP-*" artifact declaring pathological glob "<glob_payload>" in "architecture-boundaries.source-paths"
    When the code-graph boundary fitness gate evaluates the component boundaries
    Then the unsafe pattern is rejected fail-closed in bounded linear time without catastrophic backtracking
    And "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"

    Examples:
      | glob_payload                                      |
      | **/**/**/**/**/**/a*a*a*a*a*a*b.ts                |
      | packages/{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}/**/*.ts   |
      | src/a*b*c*d*e*f*g*h.ts                            |

  @security @mitigation @invalid
  Scenario Outline: Malformed YAML, prototype-polluting keys, and whitespace-only non-executable rationale fail closed
    Given an instantiated arc42 artifact exhibiting gate-bypass payload "<bypass_vector>"
    When "aisdlc verify schemas", "aisdlc verify testing", or "aisdlc verify traceability" executes
    Then the verifier rejects the artifact fail-closed with a non-zero exit code
    And "Object.prototype" remains unmodified and "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"

    Examples:
      | bypass_vector                                           |
      | duplicate verification YAML mapping keys                |
      | YAML anchor and alias expansion in frontmatter          |
      | __proto__ key inside architecture-boundaries            |
      | kind non-executable with whitespace-only rationale      |
      | verified-by-tests pointing to non-existent test file    |
