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
  I want Gate 8 (verify schemas) and dedicated Gate 15 (verify architecture / MCP verify_architecture) to reject path escapes, unconfined MCP roots, catastrophic glob patterns, stale or truncated code-graph results, legacy-omission bypasses, malformed YAML, spoofed test links, and anchored partial-pass masking fail-closed
  So that untrusted arc42 artifacts or MCP inputs cannot read host files, leak paths, stall verification, or bypass architecture compliance gates

  @security @mitigation @invalid
  Scenario Outline: Path traversal, symlink escape, .git target, or unconfined MCP root fails closed without raw path echo
    Given a repository with a confined root containing an arc42 artifact or MCP request declaring unsafe path or glob "<unsafe_value>" in "<field>"
    When Gate 8 ("aisdlc verify schemas") or Gate 15 ("aisdlc verify architecture" / MCP "verify_architecture", standalone or via "aisdlc verify all") executes
    Then the gate rejects the unsafe input fail-closed and transitions "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" to "AVC-FAILED"
    And no file outside the repository root or inside ".git/" is read and no raw untrusted caller path is echoed in diagnostics

    Examples:
      | field                                | unsafe_value                         |
      | verification[].verified-by-tests     | ../../etc/passwd                     |
      | verification[].verified-by-tests     | tests/symlink-outside.spec.ts        |
      | architecture-boundaries.source-paths | ../outside/**/*.ts                   |
      | architecture-boundaries.source-paths | .git/**                              |
      | architecture-boundaries.source-paths | /etc/hosts                           |
      | mcp.verify_architecture.root         | ../../outside-workspace              |

  @security @mitigation @invalid
  Scenario Outline: Pathological globs, poisoned code-graph cache, and MAX_INDEX_FILES truncation fail closed in bounded time
    Given a repository with a "CMP-*" artifact exercising boundary-engine hardening case "<hardening_case>"
    When Gate 15 ("aisdlc verify architecture" / MCP "verify_architecture", standalone or via "aisdlc verify all") evaluates component boundaries via fresh-disk code-graph
    Then the boundary check enforces fresh-disk bounded linear evaluation and fails closed on unsafe globs, forbidden imports hidden from stale cache, or MAX_INDEX_FILES truncation
    And "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"

    Examples:
      | hardening_case                                                         |
      | glob payload **/**/**/**/**/**/a*a*a*a*a*a*b.ts exceeding ** cap       |
      | glob payload packages/{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}/**/*.ts           |
      | glob payload src/a*b*c*d*e*f*g*h.ts exceeding per-segment * cap        |
      | stale .aisdlc/cache/code-graph.json omitting a real forbidden import   |
      | workspace file count exceeding CODE_GRAPH_LIMITS.MAX_INDEX_FILES       |

  @security @mitigation @invalid
  Scenario Outline: Legacy-exemption omissions, malformed YAML, prototype pollution, spoofed test links, and B6-R2 anchored partial-pass masking fail closed
    Given an instantiated arc42 artifact or evidence report exhibiting gate-bypass payload "<bypass_vector>"
    When Gate 8 ("aisdlc verify schemas") or Gate 15 ("aisdlc verify architecture" / MCP "verify_architecture", standalone or via "aisdlc verify all") executes
    Then the verifier rejects the bypass fail-closed with a non-zero exit code
    And "Object.prototype" remains unmodified and "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"

    Examples:
      | bypass_vector                                                                      |
      | missing or empty verification[] on an instantiated minimal or full arc42 artifact  |
      | legacy type adr instead of canonical architecture-decision-record                  |
      | missing architecture-boundaries on an executable CMP (service, dll, or function)   |
      | duplicate verification YAML mapping keys                                           |
      | YAML anchor and alias expansion in frontmatter                                     |
      | __proto__ key inside architecture-boundaries                                       |
      | kind non-executable with whitespace-only rationale                                 |
      | verified-by-tests pointing to non-existent or non-test file or missing ID token    |
      | B6-R2 anchored passing citation for check-A attempting to satisfy sibling check-B  |
