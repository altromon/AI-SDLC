---
id: SPEC-CHG-099-AST-ANTI-VACUOUS-TEST-GATE
type: delivery-spec
change-id: CHG-099-AST-ANTI-VACUOUS-TEST-GATE
profile: minor
title: "Delivery Specification: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier"
version: "1.0.0"
schema-version: "1.0"
handoff: HOF-CHG-099-AST-ANTI-VACUOUS-TEST-GATE
status: draft
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-099-AST-ANTI-VACUOUS-TEST-GATE"
  - "@automated"
citations:
  - id: UC-099-AST-ANTI-VACUOUS-TEST-GATE
    digest: sha256:e0e02916ae0e48ec82d1393debc3d82e20e7f7f73469d495c7387e901612ae2b
    comment: Primary use case.
  - id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
    digest: sha256:57b79047e32c1cb0df733ed022ed5290fbe94db96fea5a658f00039a56a059f2
    comment: Functional requirements (cited by ID).
  - id: SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION
    digest: sha256:9a835e41050be79d5149009833352559851f2a4be4a103061913bdc0bc5e2835
    comment: Nominal structured behaviour.
  - id: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
    digest: sha256:026e32b2eec114abd995dd4c6467f37203244719fe5d4e32d1ad29f18b24f1d8
    comment: Fail-closed structured behaviour.
  - id: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
    digest: sha256:a1cea10631d2e964dda3d3eff7bdce948d19d010f723c8fc0c92cb476e054941
    comment: Security confinement, bounded linear pure-static analysis, and evasion resistance.
  - id: PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
    digest: sha256:acb7cc15f8b83c7e94b660b1f257d42613dea4b43cc23406cb08f6e7cfe27e5b
    comment: Privacy workspace-relative diagnostics and zero raw test source echo.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:ffb326df57f36d51f9df0414eaee9648e77b550bf06387ced0103028d1485d74
    comment: Implementing architecture component.
---

# Delivery Specification: CHG-099-AST-ANTI-VACUOUS-TEST-GATE

## 1. Catalog Scope & Traceability (`profile: minor`, SemVer `7.0.0 -> 7.1.0`)

| Category | Canonical ID | Action | Scope Reference |
| :--- | :--- | :--- | :--- |
| Use Case | `UC-099-AST-ANTI-VACUOUS-TEST-GATE` | `ADDED` | `specs/product/uc-099-ast-anti-vacuous-test-gate.md` |
| Domain Term | `TERM-099-AST-ANTI-VACUOUS-TEST-GATE` | `ADDED` | `specs/product/term-099-ast-anti-vacuous-test-gate.md` |
| Lifecycle | `LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE` | `ADDED` | `specs/product/lc-099-test-quality-verification-lifecycle.md` |
| Requirement | `FR-099-AST-ANTI-VACUOUS-TEST-GATE-001` | `ADDED` | `specs/product/fr-099-ast-anti-vacuous-test-gate-001.md` |
| Structured Behaviour | `SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION` | `ADDED` | `TR-099-PASS` (`specs/product/sb-099-nominal-polyglot-test-quality-verification.md`) |
| Structured Behaviour | `SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS` | `ADDED` | `TR-099-FAIL` (`specs/product/sb-099-fail-vacuous-and-tautological-tests.md`) |
| Abuse Case | `ABUSE-099-01-TEST-QUALITY-PATH-ESCAPE-DOS-AND-EVASION` | `ADDED` | `specs/security/abuse-cases/abuse-099-01-test-quality-path-escape-dos-and-evasion.md` |
| Security Requirement | `SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE` | `ADDED` | `specs/security/requirements/sec-req-099-01-safe-test-quality-confinement-and-evasion-resistance.md` |
| Privacy Requirement | `PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION` | `ADDED` | `specs/privacy/requirements/priv-req-099-01-test-quality-diagnostic-minimization.md` |
| Architecture Component | `CMP-083-PDAC-V03-ENGINE` | `MODIFIED` | `specs/architecture/CMP-083-PDAC-V03-ENGINE.md` |

## 2. Functional Acceptance Scenarios (BDD Gherkin)

```gherkin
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
```

## 3. Security & Privacy Acceptance Scenarios

```gherkin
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
```
