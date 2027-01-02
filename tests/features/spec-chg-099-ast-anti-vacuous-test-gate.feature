# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/changes/active/chg-099-ast-anti-vacuous-test-gate/spec.md
# ID Requerimiento: SPEC-CHG-099-AST-ANTI-VACUOUS-TEST-GATE
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@CHG-099-AST-ANTI-VACUOUS-TEST-GATE @FR-099-AST-ANTI-VACUOUS-TEST-GATE-001 @UC-099-AST-ANTI-VACUOUS-TEST-GATE @functional @automated
Feature: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier
  As an ACT-HUMAN-ENGINEER
  I want dedicated Gate 16 (aisdlc verify test-quality / pnpm run verify:test-quality / MCP verify_test_quality, orchestrated inside aisdlc verify all, aisdlc check, and MCP verify full profile) to statically analyze test suites across 6 language ecosystems
  So that tautological, assertionless, exception-swallowing, empty, or SUT-decoupled tests are blocked fail-closed without fixture false positives or breaking schema changes

  @nominal
  Scenario: Meaningful polyglot test suites with fixture strings and finally cleanup blocks pass Gate 16 with zero violations
    Given a repository containing meaningful automated tests across TypeScript/JavaScript (it, test, it.each, test.each), Python (def test_*), Go (func Test*), Rust (#[test] fn *), C# ([Fact], [Theory], [Test]), and Java (@Test)
    And test files exercise imported or external SUT symbols, helpers, CLI commands, filesystem state, or runtime calls with non-tautological assertions or recognized assertion/test-fail/BDD-runner primitives (or strictly file-local assert*/expect* helpers whose own AST body asserts or throws; never blanket verify*/check*), while optionally embedding vacuous snippets inside string/template-literal fixtures and cleanup statements inside finally blocks
    When dedicated Gate 16 (aisdlc verify test-quality, pnpm run verify:test-quality, MCP verify_test_quality, aisdlc verify all, aisdlc check, or MCP verify with profile full) executes
    Then Gate 16 analyzes TS/JS via native ts-morph AST and Python/Go/Rust/C#/Java via linear comment- and string-stripped structural scanners with zero false positives and exits 0

  @invalid
  Scenario: Tautological, assertionless, swallowed-exception, trivial-empty, or SUT-decoupled tests fail closed across all 6 languages
    Given a repository containing a test case exhibiting TAUTOLOGICAL_ASSERTION, ASSERTIONLESS_TEST, SWALLOWED_EXCEPTION, TRIVIAL_EMPTY_TEST, or NO_SUT_COUPLING_TEST in TypeScript/JavaScript, Python, Go, Rust, C#, or Java
    When dedicated Gate 16 (aisdlc verify test-quality, pnpm run verify:test-quality, MCP verify_test_quality, aisdlc verify all, aisdlc check, or MCP verify with profile full) executes
    Then Gate 16 fails closed with deterministic actionable diagnostics citing the workspace-relative POSIX file path, 1-indexed line number, bounded sanitized testName, and exact defect code

@CHG-099-AST-ANTI-VACUOUS-TEST-GATE @SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE @PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION @security @privacy @gdpr @mitigation @automated
Feature: Confinement, Bounded Pure-Static Analysis, Evasion Resistance, and Privacy-Minimized Gate 16 Diagnostics
  @security @mitigation @invalid
  Scenario: Symlinks, .git paths, unconfined MCP roots, oversized files (>2 MiB), ReDoS payloads, executable test payloads, and inline evasions fail closed safely
    Given a repository or MCP verify_test_quality call presenting a symlink escape, ancestor symlink, .git test file, external/traversal MCP root, >2 MiB test file, pathological comment/string payload, top-level side-effect payload, or inline test-theater evasion
    When dedicated Gate 16 executes standalone or via aisdlc verify all, aisdlc check, or MCP verify with profile full
    Then Gate 16 never reads outside canonical repoRoot or .git/, never executes or imports test files, completes in bounded linear time, and fails closed on unsafe inputs or evasions

  @privacy @gdpr @nominal
  Scenario: Gate 16 CLI outputs, MCP verify_test_quality responses, and mcp-audit.jsonl emit only workspace-relative POSIX paths and bounded metadata without raw test source echo
    Given a repository containing failing test cases whose bodies embed credentials, synthetic emails, or host OS path prefixes
    When Gate 16 (aisdlc verify test-quality, aisdlc verify test-quality --json, MCP verify_test_quality, or aisdlc verify all) reports violations or confinement rejections
    Then every emitted path is a repoRoot-relative POSIX path and zero host path prefixes, OS usernames, raw caller MCP roots, raw confinement error messages, or raw test source lines appear in CLI output, MCP responses, or mcp-audit.jsonl
