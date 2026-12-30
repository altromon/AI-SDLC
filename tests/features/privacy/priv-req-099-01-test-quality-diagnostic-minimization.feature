# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/privacy/requirements/priv-req-099-01-test-quality-diagnostic-minimization.md
# ID Requerimiento: PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Workspace-Relative Path Normalization and Zero Raw Test Source Echo for Gate 16 Test Quality Diagnostics
  As a Data Protection Officer governing AI-SDLC
  I want dedicated Gate 16 (aisdlc verify test-quality, MCP verify_test_quality, and mcp-audit.jsonl) to emit only workspace-relative POSIX paths and bounded safe structural metadata
  So that OS usernames, absolute host paths, raw caller MCP root inputs, raw confinement error messages, and raw test source lines containing credentials or PII fixtures never leak into CLI logs, MCP responses, audit logs, CI artifacts, or LLM prompts

  @privacy @gdpr @nominal
  Scenario Outline: Gate 16 CLI outputs, MCP verify_test_quality responses, and mcp-audit.jsonl emit workspace-relative POSIX paths only
    Given a repository located under "<host_path_prefix>" containing polyglot test suites analyzed by Gate 16
    When "<surface>" executes against the repository
    Then every emitted file path in CLI text or "--json" output, MCP "verify_test_quality" responses, and "mcp-audit.jsonl" is a repoRoot-relative POSIX path
    And zero occurrences of "<host_path_prefix>", OS usernames, Windows drive prefixes, or Git author emails appear in any output or audit record

    Examples:
      | host_path_prefix           | surface                            |
      | /home/operator/workspace   | aisdlc verify test-quality         |
      | /Users/operator/workspace  | aisdlc verify test-quality --json  |
      | C:\Users\operator\repo     | MCP verify_test_quality            |
      | /home/operator/workspace   | aisdlc verify all                  |

  @privacy @gdpr @boundary
  Scenario: Violation diagnostics emit bounded structural metadata without echoing raw test source lines, credentials, or PII fixtures
    Given a test case triggering a Gate 16 violation whose body contains an embedded credential literal and an incidental synthetic email "fixture@example.com" inside an assertion expression
    When Gate 16 ("aisdlc verify test-quality", "aisdlc verify test-quality --json", or MCP "verify_test_quality") evaluates the repository
    Then the violation diagnostic emits only bounded safe structural metadata ("file", "line", bounded and sanitized "testName", "code", and a fixed message)
    And zero raw test body lines, raw assertion expressions, embedded credentials, incidental emails, or source excerpts appear in CLI output, MCP responses, or "mcp-audit.jsonl"

  @privacy @gdpr @invalid
  Scenario: Rejected unconfined MCP root or path escape fails closed without leaking raw root inputs or confinement error messages
    Given an MCP "verify_test_quality" request supplying an unconfined caller root "/Users/operator/private" or a test path escaping canonical "repoRoot"
    When Gate 16 fails closed via "resolveStrictConfinedRoot" or "assertConfinedPath"
    Then the error response and "mcp-audit.jsonl" record reject the unsafe input without exposing "/Users/operator/private", OS usernames, raw caller MCP "root" inputs, or raw "assertConfinedPath"/"resolveStrictConfinedRoot" error messages
