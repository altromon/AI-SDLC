# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/privacy/requirements/priv-req-084-01-gherkin-evidence-and-diagnostic-minimization.md
# ID Requerimiento: PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Data Minimization for Verification Evidence JSON, Gherkin Compiler Outputs, Diagnostics, and BDD Execution Logs
  As a Data Protection Officer governing AI-SDLC
  I want compiled .feature files, AISDLC005/AISDLC006/PRODUCT080-081 diagnostics, BDD execution outputs, and reports/verification-evidence.json to exclude OS usernames, Git author emails, and environment secrets
  So that repository specifications, CI logs, and evidence artifacts satisfy GDPR Art. 5(1)(c) and Art. 25 data minimization

  @privacy @gdpr @nominal
  Scenario: Verification evidence JSON and compiled feature files exclude OS home paths, Git emails, and environment secrets
    Given a repository located under "/Users/operator/workspace" with Git author email "dev@example.com" and secret environment variables set
    When "aisdlc gherkin extract" and "pnpm run test:bdd" execute to compile ".feature" files and emit "reports/verification-evidence.json"
    Then compiled ".feature" headers and comments contain only deterministic "# language: en|es" directives, tags, and structured SB/LC clauses
    And "reports/verification-evidence.json" contains only closed-schema fields with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets

  @privacy @gdpr @boundary
  Scenario Outline: Compiler and verifier diagnostics normalize paths to repo-relative POSIX format without echoing PII
    Given a workspace under "<host_path_prefix>" triggering diagnostic "<diagnostic_code>"
    When "<command>" executes with JSON and text output
    Then every emitted file path is normalized relative to "repoRoot" using POSIX separators
    And the diagnostic output contains zero occurrences of "<host_path_prefix>", Git author emails, or environment secrets

    Examples:
      | host_path_prefix          | diagnostic_code | command               |
      | /Users/operator/repo      | AISDLC005       | aisdlc verify gherkin |
      | C:\Users\operator\repo    | AISDLC006       | aisdlc verify testing |
      | /home/operator/repo       | PRODUCT080      | aisdlc verify testing |

  @privacy @gdpr @invalid
  Scenario: Undeclared operator or PII fields injected into reports/verification-evidence.json are rejected fail-closed
    Given "reports/verification-evidence.json" contains an undeclared field such as "operator-email" or "host-path"
    When "aisdlc verify testing" validates the evidence file against "verification-evidence.schema.json"
    Then diagnostic "PRODUCT080" rejects the undeclared field using its RFC 6901 JSON Pointer without echoing raw PII values
    And the command exits with status "1"
