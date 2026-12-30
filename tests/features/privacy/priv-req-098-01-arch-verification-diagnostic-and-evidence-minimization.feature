# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/privacy/requirements/priv-req-098-01-arch-verification-diagnostic-and-evidence-minimization.md
# ID Requerimiento: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
# Versión: 0.2.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Workspace-Relative Path Normalization and Data Minimization for Architecture Verification Diagnostics, MCP Responses, and Evidence
  As a Data Protection Officer governing AI-SDLC
  I want Gate 8 (aisdlc verify schemas), dedicated Gate 15 (aisdlc verify architecture and MCP verify_architecture, orchestrated inside aisdlc verify all), and reports/verification-evidence.json to emit only workspace-relative POSIX paths and bounded safe metadata
  So that OS usernames, absolute host paths, raw assertConfinedPath err.message, raw js-yaml mark.snippet, source-file contents, secrets, and raw rationale prose never leak into CLI logs, MCP responses, CI artifacts, or LLM prompts

  @privacy @gdpr @nominal
  Scenario Outline: Gate 8, Gate 15 CLI/MCP responses, and B6-R2 closed verification evidence emit workspace-relative POSIX paths only
    Given a repository located under "<host_path_prefix>" containing breaking v7 minimal and full arc42 artifacts across all 13 closed schemas with required verification[] entries and required executable CMP architecture-boundaries
    When "<surface>" executes against the repository
    Then every emitted path in CLI diagnostics, MCP "verify_architecture" responses, and "reports/verification-evidence.json" (conforming to closed B6-R2 "evidenceTargetId" and "evidenceCitationRecord" with "additionalProperties: false") is a repoRoot-relative POSIX path
    And zero occurrences of "<host_path_prefix>", OS usernames, Git author emails, raw "rationale" prose, or environment secrets appear in the outputs

    Examples:
      | host_path_prefix           | surface                     |
      | /home/operator/workspace   | aisdlc verify schemas       |
      | /Users/operator/workspace  | aisdlc verify architecture  |
      | C:\Users\operator\repo     | MCP verify_architecture     |
      | /home/operator/workspace   | aisdlc verify all           |

  @privacy @gdpr @boundary
  Scenario: Schema, YAML, boundary violation, and rationale diagnostics emit bounded metadata without echoing source bodies, snippets, secrets, or raw rationale
    Given an executable "CMP-*" artifact whose source file contains an incidental email "dev@example.com" and secret literal alongside a forbidden import
    And an instantiated arc42 artifact triggering a breaking v7 schema error, malformed YAML frontmatter, or invalid "verification[].rationale" containing an incidental identifier or secret token
    When Gate 8 ("aisdlc verify schemas") and dedicated Gate 15 ("aisdlc verify architecture" and MCP "verify_architecture", standalone or via "aisdlc verify all") evaluate the repository
    Then CLI diagnostics and MCP "verify_architecture" responses report only bounded structural metadata (offending artifact ID, verification entry or boundary rule kind, JSON Pointer, deterministic violation code, and workspace-relative POSIX paths)
    And zero arbitrary source-file contents, incidental emails, secrets, raw "js-yaml" "mark.snippet" excerpts, or raw "rationale" strings are echoed into CLI output, MCP "verify_architecture" responses, or "reports/verification-evidence.json"

  @privacy @gdpr @invalid
  Scenario: Rejected out-of-workspace path, symlink escape, or unconfined MCP root fails closed without leaking host paths or raw assertConfinedPath err.message
    Given an arc42 artifact referencing an out-of-workspace path or symlink resolving under "/Users/operator/private" or an MCP "verify_architecture" request targeting an unconfined host root under "/Users/operator/private"
    When Gate 8 ("aisdlc verify schemas"), dedicated Gate 15 ("aisdlc verify architecture" or MCP "verify_architecture"), or "aisdlc verify all" fails closed
    Then the failure diagnostic and MCP error response reject the unsafe reference without exposing "/Users/operator/private", OS usernames, raw "assertConfinedPath" "err.message", or host environment metadata
