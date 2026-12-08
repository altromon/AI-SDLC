---
id: SPEC-CHG-084-GHERKIN-SB-LC-COMPILER
type: delivery-spec
change-id: CHG-084-GHERKIN-SB-LC-COMPILER
title: "Delivery Specification: Gherkin SB/LC Compiler, Sneak Paths, Verification Evidence and Root BDD CI"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-084-GHERKIN-SB-LC-COMPILER"
status: draft
profile: major
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-084-GHERKIN-SB-LC-COMPILER"
  - "@automated"
  - "@regression"
pdac-scope: cited
citations:
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:b737e1c65d08024de14a57276b92a8840ce5fba502b7cace1be85b5d1da1b5c1
  - id: FR-084-01-SB-LC-GHERKIN-COMPILER
    digest: sha256:5ec84f09f898c160a172ddccbb9a958f835214ae2993248d282ba64adf4b67fd
  - id: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
    digest: sha256:02cb11f3f399c4cbbc937e0447be4ac0ca07432520f02223b8b10893f44dd612
  - id: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
    digest: sha256:5d9afc41e084dd177998205bffc24421728dfd5679b27015eb370ba7bb0ad13f
  - id: FR-084-04-ROOT-BDD-CI-WIRING
    digest: sha256:5db2020c78aedd83104454fe5dad3680c3ff8120196a78334cda7a1b5e8fb14b
  - id: SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
    digest: sha256:f229e24fcb6dd43d7545f14c941296e50253b800ef704373dfb75947c07984cd
  - id: SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
    digest: sha256:03664abbb82264bc72ca857e1a10f10c100c447a7e64b831ba1ac4a59f3b9cee
  - id: SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
    digest: sha256:65a9bc001709f507fe103dd72d283bd03dfe866f7740b8d98feac8e4bdc039e9
  - id: PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
    digest: sha256:1947a2a7957e18420ffab419f5da5dcda2bbc39b2ef0b0c4142814ed118ef52f
---

# Delivery Specification: CHG-084-GHERKIN-SB-LC-COMPILER

## 1. End-to-End Delivery Acceptance Scenarios (BDD Gherkin)

```gherkin
@CHG-084-GHERKIN-SB-LC-COMPILER @functional @automated @regression
Feature: Gherkin SB/LC Compiler, Sneak Paths, Verification Evidence, and Root BDD CI Wiring
  As a human engineer or AI agent operating AI-SDLC
  I want deterministic SB-* and active LC-* sneak-path Gherkin compilation, strict AISDLC005 5-language step verification, fresh pdac-verification-evidence/v1alpha1 emission validated by verify testing, and root plus example BDD execution in CI
  So that PDaC specifications and executable BDD suites remain cryptographically synchronized with zero silent stubs or stale evidence

  @nominal
  Scenario: SB and active LC compilation, 5-language AISDLC005 check, verification evidence emission, and root plus example BDD CI pass end to end
    Given valid PDaC v0.3 "SB-*" and active "LC-*" artifacts with implemented step definitions exist
    When "aisdlc gherkin extract", "aisdlc verify gherkin", "pnpm run test:bdd", and "aisdlc verify testing" execute
    Then compiled ".feature" files start with "# language: en" or "# language: es" and are byte-identical across consecutive runs
    And each active "LC-*" with non-empty complement emits a "@LC-* @invalid @sneak-path" Scenario Outline with sorted "(non-terminal states x triggers) \ transitions" rows
    And "aisdlc verify gherkin" reports 0 "AISDLC005" errors across TypeScript, Python, Go, Rust, and C#
    And "bdd-runner.ts" emits a fresh "reports/verification-evidence.json" passing "AISDLC006" and "PRODUCT080"-"PRODUCT081"
    And "pnpm run test:bdd" executes both root "tests/steps" and "examples/sentinel-core/tests/steps" with exit code "0"

  @boundary
  Scenario Outline: Compiler, AISDLC005 verifier, and AISDLC006 evidence gate enforce exact boundary contracts
    Given a fixture repository configured with "<boundary_case>"
    When "<command>" runs
    Then the deterministic result matches "<expected_outcome>"

    Examples:
      | boundary_case                                                          | command                 | expected_outcome                                                        |
      | Spanish SB artifact with homogeneous es headings                       | aisdlc gherkin extract  | compiled feature starts with "# language: es" and Spanish keywords      |
      | active LC with 2 non-terminal states and 3 triggers (2 transitions)    | aisdlc gherkin extract  | Scenario Outline contains exactly 4 sorted sneak-path pairs             |
      | pending or ambiguous step in TS, Python, Go, Rust, or C#               | aisdlc verify gherkin   | emits blocking AISDLC005 diagnostic and exits 1                         |
      | cited SB artifact modified after verification-evidence.json emission   | aisdlc verify testing   | emits blocking AISDLC006 stale-digest diagnostic and exits 1            |
      | verification-evidence.json missing required field or duplicate test-id | aisdlc verify testing   | emits blocking PRODUCT080 or PRODUCT081 diagnostic and exits 1          |

  @invalid
  Scenario: Undefined steps, drifted compiled features, or missing verification evidence fail closed
    Given a compiled ".feature" with an undefined step or a repository missing "reports/verification-evidence.json"
    When "aisdlc verify gherkin" or "aisdlc verify testing" executes
    Then deterministic blocking diagnostics "AISDLC005" or "AISDLC006" are emitted with exit status "1"

  @security @mitigation
  Scenario: Gherkin injection, path/symlink escape, ReDoS regexes, forged evidence, and shell metacharacters fail closed
    Given untrusted SB/LC fields with newline or pipe injection, symlinked output targets, nested-quantifier step regexes "(a+)+$", or shell metacharacters in runner arguments
    When the compiler, step verifier, BDD runner, or verify testing executes
    Then injection and symlink escapes are blocked fail-closed without executing shell commands or writing outside repoRoot

  @privacy @gdpr
  Scenario: Compiled features, verification evidence JSON, and diagnostics exclude OS usernames, Git emails, and secrets
    Given a workspace under "/Users/operator/repo" with Git author email "dev@example.com" and secret environment variables set
    When "aisdlc gherkin extract", "pnpm run test:bdd", "aisdlc verify gherkin", and "aisdlc verify testing" run
    Then compiled ".feature" files, "reports/verification-evidence.json", and all diagnostics contain only repoRoot-relative POSIX paths and closed-schema fields with zero PII leakage
```
