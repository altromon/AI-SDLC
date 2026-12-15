# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-084-01-safe-gherkin-compiler-and-polyglot-regex-hardening.md
# ID Requerimiento: SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING @security @mitigation @automated @regression
Feature: Safe SB/LC Gherkin Escaping, Output Path Confinement, and ReDoS-Safe Polyglot Step Matching
  As a security engineer governing AI-SDLC
  I want the SB/LC Gherkin compiler, polyglot scaffolder, and AISDLC005 step verifier to neutralize Gherkin injection, block path/symlink escapes, and reject ReDoS regexes
  So that untrusted specifications and step definitions cannot corrupt compiled features, overwrite repository files, or stall CI

  @security @mitigation @invalid
  Scenario: Gherkin newline and pipe injection in SB or LC fields is neutralized or rejected fail-closed
    Given an "SB-*" or "LC-*" artifact containing a newline-injected "Scenario:" directive or unescaped "|" delimiter in a trigger
    When "aisdlc gherkin extract" compiles the artifact
    Then no injected "Scenario:" or forged "@tag" directive is emitted into the compiled ".feature" file
    And any table cell delimiter is deterministically escaped or compilation fails closed with exit status "1"

  @security @mitigation @invalid
  Scenario: Path traversal or symlink escape in feature output or polyglot scaffold target fails closed
    Given a feature output target or scaffold path containing ".." or a symlink pointing outside "repoRoot"
    When "aisdlc gherkin extract" or polyglot scaffolding attempts to write the file
    Then execution fails closed with exit status "1"
    And zero files outside the confined output directory are created or modified

  @security @mitigation @invalid
  Scenario: Pathological nested-quantifier regex in polyglot step definitions is rejected without backtracking stall
    Given a polyglot step file containing a catastrophic-backtracking regex pattern such as "(a+)+$"
    When "aisdlc verify gherkin" evaluates "AISDLC005" step bindings
    Then the unsafe regex is rejected deterministically in bounded time without hanging
    And the gate fails closed with exit status "1"
