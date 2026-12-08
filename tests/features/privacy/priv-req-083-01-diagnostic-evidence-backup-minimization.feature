# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/privacy/requirements/priv-req-083-01-diagnostic-evidence-backup-minimization.md
# ID Requerimiento: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION @privacy @gdpr @automated @regression @pdac-output-pii-minimization
Feature: PDaC Diagnostic, Verification Evidence, and Migration Backup Data Minimization
  As a Data Protection Officer (DPO)
  I want PDaC v0.3 diagnostics, evidence manifests, and migration backups to exclude operator identifiers
  So that host-path usernames and author names or emails never leak into CLI output, Git history, CI logs, or AI agent prompts

  @nominal
  Scenario: PDaC verification and recite outputs expose only repoRoot-relative POSIX paths
    Given a repository checked out at host path "/home/operator/work/ai-sdlc"
    And a specification whose revision history contains the author "Dev Example <dev@example.com>"
    When "aisdlc verify pdac --json" and "aisdlc pdac recite --dry-run --json" run against the repository
    Then every emitted "file" attribute is a repoRoot-relative POSIX path
    And no output contains "/home/operator", "Dev Example", or "dev@example.com"

  @boundary
  Scenario Outline: Minimization holds at every PDaC v0.3 output boundary
    Given a workspace containing "<input_condition>"
    When "<cli_operation>" executes against the workspace
    Then the result satisfies "<minimization_outcome>"

    Examples:
      | input_condition                                                   | cli_operation             | minimization_outcome                                                    |
      | frontmatter scalar "dev@example.com" violating the schema at /title | aisdlc verify pdac --json | PRODUCT002 reports pointer "/title" without echoing "dev@example.com"   |
      | invalid enum or pattern scalar "dev@example.com" in frontmatter     | aisdlc verify schemas     | schemas.ts reports field and structural rule without echoing err.data   |
      | Windows checkout under "C:\Users\operator\repo" with CRLF artifacts | aisdlc verify schemas     | diagnostics use relative POSIX paths without "C:\Users\operator"        |
      | migration of 1 legacy artifact authored by "dev@example.com"        | aisdlc migrate            | backup stays under gitignored ".backup/" and summary lists relative paths |
      | backup manifest written for a migrated artifact                     | aisdlc migrate            | manifest.json holds only relative path, sha256, and bytes per entry     |

  @invalid
  Scenario: Undeclared operator identity fields in verification evidence are rejected
    Given a "verification-evidence" manifest declaring the undeclared property "operator-email" with value "dev@example.com"
    When "aisdlc verify pdac --json" validates the manifest
    Then a "PRODUCT002" diagnostic is emitted at pointer "/operator-email" and the command exits with status "1"
    And the diagnostic output does not contain "dev@example.com"
