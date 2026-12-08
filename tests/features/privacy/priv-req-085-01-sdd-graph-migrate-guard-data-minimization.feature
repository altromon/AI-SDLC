# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/privacy/requirements/priv-req-085-01-sdd-graph-migrate-guard-data-minimization.md
# ID Requerimiento: PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Data Minimization and Zero Host-Path or PII Leakage Across v5.0.0 Migration, PDaC Artifact Graph, MCP sdd_deposit, and Post-Edit Guard
  As a Data Protection Officer governing AI-SDLC
  I want v5.0.0 migration backups and reports, PDaC graph/inspector/traceability/context-packer/export outputs, MCP sdd_deposit responses, and guard-post-edit.cjs diagnostics to exclude absolute host paths, OS usernames, Git author emails, and environment secrets
  So that repository outputs, CI logs, and LLM prompt contexts satisfy GDPR Art. 5(1)(c) and Art. 25 data minimization

  @privacy @gdpr @nominal
  Scenario: Migration v5.0.0 backups, migration reports, and PDaC graph/inspector/traceability/context/export outputs emit only repo-relative POSIX paths without PII
    Given a repository located under "/Users/operator/workspace" with Git author email "dev@example.com" and secret environment variables set
    When "aisdlc migrate", "aisdlc report dashboard", "aisdlc inspect", "aisdlc verify traceability", "aisdlc context pack", and "scripts/export-active-requirements.ts" execute
    Then the automatic "TERM-085-V5-MIGRATION-BACKUP" directory is confined inside gitignored ".backup/" within "repoRoot"
    And all migration reports, backup manifests, graph/inspector/traceability/context-pack outputs, and bilingual active-requirements exports contain only "repoRoot"-relative POSIX paths with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets

  @privacy @gdpr @boundary
  Scenario Outline: MCP sdd_deposit responses and guard-post-edit.cjs diagnostics normalize host paths across operating systems without leaking operator PII
    Given a workspace located under "<host_path_prefix>" processing "<surface>"
    When "<surface>" emits a response or reminder diagnostic
    Then every emitted file path is normalized relative to "repoRoot" using POSIX separators
    And the output contains zero occurrences of "<host_path_prefix>", Git author emails, or environment secrets

    Examples:
      | host_path_prefix       | surface                |
      | /Users/operator/repo   | sdd_deposit            |
      | C:\Users\operator\repo | guard-post-edit.cjs    |
      | /home/operator/repo    | aisdlc migrate --json  |

  @privacy @gdpr @invalid
  Scenario: Rejected MCP sdd_deposit requests, failed v5.0.0 migrations, and out-of-workspace guard payloads do not leak host paths or raw PII
    Given an invalid "sdd_deposit" payload, a "MIGRATION-FAILED" rename collision under "C:\Users\operator\repo", and an out-of-workspace "tool_input.Path" targeting "C:\Users\operator\secret.md"
    When each handler emits its fail-closed error or ignores the out-of-workspace path
    Then zero emitted error messages, JSON responses, or hook diagnostics contain "C:\Users\operator", OS usernames, Git emails, or "process.env" values
