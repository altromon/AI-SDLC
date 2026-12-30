# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/privacy/requirements/priv-req-098-01-arch-verification-diagnostic-and-evidence-minimization.md
# ID Requerimiento: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Workspace-Relative Path Normalization and Data Minimization for Architecture Verification Diagnostics, Reports, and Evidence
  As a Data Protection Officer governing AI-SDLC
  I want architecture verification diagnostics, Markdown traceability and testing reports, boundary violation outputs, and reports/verification-evidence.json to emit only workspace-relative POSIX paths and bounded safe metadata
  So that OS usernames, absolute host paths, source-file contents, secrets, and raw rationale prose never leak into CLI logs, reports, CI artifacts, or LLM prompts

  @privacy @gdpr @nominal
  Scenario Outline: Architecture verification diagnostics, Markdown reports, and evidence emit workspace-relative POSIX paths only
    Given a repository located under "<host_path_prefix>" containing minimal and full arc42 artifacts with verification entries and CMP architecture-boundaries
    When "<command>" executes against the repository
    Then every emitted path in CLI output, "reports/TRACEABILITY_MATRIX.md", testing coverage reports, and "reports/verification-evidence.json" is a repoRoot-relative POSIX path
    And zero occurrences of "<host_path_prefix>", OS usernames, Git author emails, or environment secrets appear in the outputs

    Examples:
      | host_path_prefix           | command                     |
      | /home/operator/workspace   | aisdlc verify schemas       |
      | /Users/operator/workspace  | aisdlc verify testing       |
      | C:\Users\operator\repo     | aisdlc verify traceability  |

  @privacy @gdpr @boundary
  Scenario: Boundary violation and invalid-rationale diagnostics emit bounded metadata without echoing source bodies or raw secrets
    Given a "CMP-*" artifact whose source file contains an incidental email "dev@example.com" and secret literal alongside a forbidden import
    And an architecture artifact declaring an invalid "verification[].rationale" containing an incidental identifier or secret token
    When "aisdlc verify testing" and "aisdlc verify traceability" evaluate the repository
    Then diagnostics report only the offending artifact ID, verification or boundary rule metadata, and workspace-relative POSIX paths
    And no arbitrary source-file contents, incidental emails, secrets, or raw unbounded rationale strings are echoed into CLI output, Markdown reports, or evidence JSON

  @privacy @gdpr @invalid
  Scenario: Rejected out-of-workspace path or symlink escape does not leak resolved host paths in failure diagnostics
    Given an arc42 artifact referencing an out-of-workspace path or symlink resolving under "/Users/operator/private"
    When "aisdlc verify schemas", "aisdlc verify testing", or "aisdlc verify traceability" fails closed
    Then the failure diagnostic rejects the unsafe reference without exposing "/Users/operator/private" or host environment metadata
