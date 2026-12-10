# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/changes/active/chg-087/spec.md
# ID Requerimiento: SPEC-CHG-087
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@CHG-087 @functional @automated
Feature: Polyglot Mutation Testing Engines, Deterministic Normalizers, Per-Engine Ratchet, and Doctor Availability (AISDLC007)
  As an AI-SDLC engineer
  I want gate AISDLC007 to auto-detect workspace stacks and evaluate all six supported mutation engines with deterministic report normalization, independent per-engine ratcheting, and doctor tool availability reporting
  So that every stack in a polyglot repository enforces mutation test effectiveness without one stack masking the regression of another

  @nominal @SB-087-NOMINAL-ENGINE-REPORT-NORMALIZATION
  Scenario Outline: Normalize each supported engine native report fixture into a deterministic mutation report summary
    Given a realistic native report fixture for engine "<engine>" with known mutant counts and no local mutation tool installed
    When "aisdlc verify mutation --engine <engine> --report <fixture>" evaluates gate "AISDLC007"
    Then the normalized summary counts and score equal the expected deterministic values for "<engine>"
    And normalizing the same fixture twice produces identical summaries without spawning any engine tool

    Examples:
      | engine        | fixture                                |
      | stryker-js    | reports/mutation/mutation.json         |
      | stryker-net   | StrykerOutput/reports/mutation-report.json |
      | pitest        | target/pit-reports/mutations.xml       |
      | mutmut        | reports/mutation/mutmut.json           |
      | cargo-mutants | mutants.out/outcomes.json              |
      | gremlins      | reports/mutation/gremlins.json         |

  @nominal @SB-087-NOMINAL-MULTI-ENGINE-PER-ENGINE-RATCHET
  Scenario: Auto-detect multiple stacks, evaluate every detected engine, and persist per-engine baselines non-destructively
    Given a polyglot workspace in which TypeScript and Python stacks are auto-detected
    And a quality-baseline.json with existing AST violations and mutation.engines entries for detected and non-evaluated engines
    And valid native reports for every detected engine meeting their own baselines and min_mutation_score
    When "aisdlc verify mutation --update-baseline" is executed without "--engine"
    Then every auto-detected engine is evaluated and gate "AISDLC007" transitions to "GATE-PASSED" with exit code 0
    And text and "--json" outputs list each evaluated engine with its own score, baseline, and verdict
    And "quality-baseline.json" updates each evaluated engine under "mutation.engines.<engine>" while preserving AST violations and non-evaluated engine baselines

  @nominal @SB-087-NOMINAL-ENGINE-OVERRIDE
  Scenario: Explicit --engine override bypasses auto-detection and unknown engine ids fail closed
    Given a multi-stack workspace with a valid PITest report
    When "aisdlc verify mutation --engine pitest" is executed
    Then only the "pitest" engine is resolved and evaluated while other stacks are untouched
    When "aisdlc verify mutation --engine invalid-engine" is executed
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code listing all six supported engine ids

  @nominal @SB-087-NOMINAL-LEGACY-MUTATION-BASELINE-COMPAT
  Scenario: Legacy CHG-086 top-level mutation baseline remains valid as the stryker-js baseline
    Given a Stryker-only workspace whose quality-baseline.json contains only the legacy CHG-086 top-level mutation block without mutation.engines
    And a valid Stryker report meeting or regressing below the legacy baseline
    When "aisdlc verify mutation" evaluates gate "AISDLC007" without "--engine"
    Then "stryker-js" ratchets against the legacy top-level mutation baseline with unchanged CHG-086 verdict and output fields
    And a score below the legacy baseline blocks gate "AISDLC007"

  @regression @SB-087-FAIL-1-PER-ENGINE-REGRESSION
  Scenario: Single-engine regression blocks gate AISDLC007 without cross-engine compensation or baseline writes
    Given a multi-stack workspace with per-engine baselines and ratchet mode enabled
    And reports where one engine scores below its own baseline while sibling engines exceed theirs
    When "aisdlc verify mutation --update-baseline" evaluates gate "AISDLC007"
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code naming the regressing engine, score, threshold, and delta
    And "quality-baseline.json" is not modified

  @invalid @SB-087-FAIL-2-MISSING-ENGINE-TOOL
  Scenario: Missing mutation engine tool fails closed under --run and warns with identical remediation in aisdlc doctor
    Given a Rust workspace whose detected engine is "cargo-mutants" and the tool is not resolvable on trusted PATH
    When "aisdlc verify mutation --run" evaluates gate "AISDLC007"
    Then gate "AISDLC007" transitions from "ENGINE-RESOLUTION" to "GATE-BLOCKED" with a non-zero exit code naming "cargo-mutants" and an install remediation
    And "aisdlc doctor" reports "cargo-mutants" as unavailable at warning severity with the same remediation

  @invalid @SB-087-FAIL-3-MALFORMED-ENGINE-REPORT
  Scenario Outline: Missing, malformed, zero-mutant, or out-of-range native reports fail closed naming engine and report path
    Given engine "<engine>" targeting report "<path>" with defect "<defect>"
    When "aisdlc verify mutation" normalizes the report during "REPORT-NORMALIZING"
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code naming "<engine>" and "<path>"
    And no baseline is updated

    Examples:
      | engine        | path                                 | defect                     |
      | pitest        | target/pit-reports/missing.xml       | nonexistent file           |
      | pitest        | target/pit-reports/truncated.xml     | malformed XML              |
      | mutmut        | reports/mutation/negative.json       | negative mutant count      |
      | cargo-mutants | mutants.out/empty-outcomes.json      | zero scored mutants        |
      | gremlins      | reports/mutation/unrecognized.json   | unrecognized JSON schema   |

@CHG-087 @SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT @SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET @security @mitigation @automated
Feature: Polyglot Mutation Runner Hardening, Path Confinement, XXE-Free XML Parsing, and Prototype-Safe Per-Engine Ratchet
  As an AI-SDLC security engineer
  I want polyglot engine selection, subprocess dispatch, path confinement, XML/JSON normalization, and per-engine baseline persistence to enforce fail-closed security controls
  So that crafted inputs or reports cannot execute arbitrary binaries, read host files, exhaust memory, pollute prototypes, or bypass the ratchet

  @security @mitigation
  Scenario Outline: Untrusted --engine values and workspace-local binary shims are rejected fail-closed with shell: false
    Given a polyglot workspace invoking "aisdlc verify mutation --run" with "<case>" payload "<payload>"
    When "@aisdlc/core" validates the closed six-engine allowlist and resolves binaries from trusted system PATH
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code
    And no shell process or workspace-local shim is executed

    Examples:
      | case           | payload           |
      | invalid-engine | mutmut; whoami    |
      | invalid-engine | $(id)             |
      | invalid-engine | ./evil-runner     |
      | local-shim     | ./mvnw            |
      | local-shim     | ./dotnet          |

  @security @mitigation
  Scenario Outline: PITest XXE/Billion Laughs XML, prototype pollution JSON, and out-of-range per-engine baselines fail closed
    Given a malicious payload for "<engine>" containing "<attack>"
    When "@aisdlc/core" normalizes the report or loads "quality-baseline.json"
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code
    And no external entity is resolved, "Object.prototype" remains unpolluted, and "quality-baseline.json" is untouched

    Examples:
      | engine        | attack                                                                                     |
      | pitest        | <!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><mutations/>                     |
      | pitest        | <!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;">]><mutations/>               |
      | stryker-net   | {"__proto__":{"polluted":true},"files":{}}                                                 |
      | cargo-mutants | {"outcomes":[{"summary":"CaughtMutant"}],"__proto__":{"polluted":true}}                    |
      | gremlins      | baseline mutation.engines.__proto__ or non-finite score outside [0, 100]                   |
