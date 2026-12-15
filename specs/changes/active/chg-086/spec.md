---
id: SPEC-CHG-086
type: delivery-spec
change-id: CHG-086
profile: minor
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-086"
  - "@automated"
citations:
  - id: UC-086-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:f3fa7692d88689705f218b3633b6b44df466f9bb61ba51b008d279ef6e243239
  - id: SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE
    digest: sha256:ed1cc903bcf2deadbe909bbbf15b90cf2d89e15956e5a278f18695de02a6637c
  - id: SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007
    digest: sha256:ac04a9e3b4638239e59f5b41d0167ccaeea3c011e6b3fa5247f0aa49f78354bd
  - id: SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT
    digest: sha256:91efd736015185c164c94983b879ebaf83a9025883cdb04467b0c9fd0c5a9a47
  - id: SB-086-FAIL-3-LICENSE-VIOLATION-OR-BASELINE-WRITE-ERROR
    digest: sha256:17cb25acd263796f247334166e3fe5cb0b04aa107320ac1967d3c6131b14219d
  - id: FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:9f5e055d8765b7f5bcf44182c069fd2158b9f6947dffb3e09b8b5cc1300ec680
  - id: FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
    digest: sha256:43227f9e55894fd845fcb476710a4ea5265d8558490c14dab9056562ababb7ff
  - id: FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE
    digest: sha256:fb07910b584becec26c8cde60a523b75b0c44bae4d2a6fdd57d6b50222aa73a0
  - id: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
    digest: sha256:b3001368dfebad4147fe18e23fff5777d71be2bede5a7b0ceeb161192637b5a0
---

# Delivery Specification: CHG-086

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-086 @functional @automated
Feature: Blocking Mutation Testing Gate (AISDLC007) with Stryker, Baseline Ratchet, CLI, and CI Incremental Cache
  As an AI-SDLC engineer
  I want a blocking mutation testing gate (AISDLC007) with baseline ratchet persistence, CLI integration, and cached CI execution
  So that weak tests cannot pass while mutation scores regress

  @nominal @SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE
  Scenario: Mutation gate AISDLC007 passes ratchet evaluation and updates baseline without losing AST violations
    Given a workspace configured with Stryker vitest-runner covering packages/core, packages/cli, and packages/mcp
    And a quality-baseline.json containing existing AST violations and a registered mutation baseline with ratchet_mode enabled
    And a valid Stryker JSON mutation report whose computed mutation score meets or exceeds the registered baseline
    When "aisdlc verify mutation" evaluates gate "AISDLC007" with "--update-baseline"
    Then gate "AISDLC007" transitions to "GATE-PASSED" and exits with code 0
    And "quality-baseline.json" persists the updated mutation score while preserving all existing AST violations

  @nominal @verify-all
  Scenario: aisdlc verify all evaluates AISDLC007 when a mutation report exists or --with-mutation is passed and skips Stryker otherwise
    Given a workspace with quality-policy.yaml and no pre-existing mutation report at "reports/mutation/mutation.json"
    When "aisdlc verify all" runs without "--with-mutation"
    Then gate "AISDLC007" skips invoking Stryker so local verification remains fast
    When a valid report exists at "reports/mutation/mutation.json" or "--with-mutation" is passed
    Then "aisdlc verify all" evaluates gate "AISDLC007" and includes its verdict in the aggregate result

  @regression @SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007
  Scenario: Mutation score regression below registered baseline blocks gate AISDLC007 under ratchet mode
    Given a quality-baseline.json with a registered mutation score baseline and ratchet_mode enabled in quality-policy.yaml
    And a valid Stryker JSON mutation report whose computed mutation score is lower than the registered baseline
    When "aisdlc verify mutation" evaluates gate "AISDLC007"
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with diagnostic code "AISDLC007" and a non-zero exit code
    And "quality-baseline.json" is not modified to lower the registered floor

  @invalid @SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT
  Scenario Outline: Missing, unreadable, or malformed Stryker mutation report fails closed
    Given a CLI invocation of "aisdlc verify mutation --report <path>" targeting "<case>"
    When gate "AISDLC007" attempts to load and parse the Stryker mutation report
    Then gate "AISDLC007" transitions from "REPORT-PENDING" to "GATE-BLOCKED" with a non-zero exit code
    And diagnostic output reports an actionable "AISDLC007" error without an unhandled crash

    Examples:
      | path                                | case                    |
      | reports/mutation/nonexistent.json   | missing file            |
      | reports/mutation/malformed.json     | invalid JSON syntax     |
      | reports/mutation/missing-files.json | missing files object    |

  @compliance @SB-086-FAIL-3-LICENSE-VIOLATION-OR-BASELINE-WRITE-ERROR
  Scenario: Transitive license violation or baseline write failure blocks gate AISDLC007 safely
    Given Stryker devDependencies are audited against "license-policy.yaml" and "THIRD_PARTY_NOTICES.md"
    When a disallowed license is detected or writing "--update-baseline" fails
    Then verification transitions to "GATE-BLOCKED" with a non-zero exit code
    And pre-existing AST violation records in "quality-baseline.json" remain intact
```

---

## 2. Cybersecurity and Mitigation Scenarios (Abuse Scenarios)

```gherkin
@CHG-086 @SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT @security @mitigation @automated
Feature: Shell-Free Stryker Execution, Workspace Path Confinement, and Fail-Closed Mutation Report Validation
  As an AI-SDLC security engineer
  I want Stryker execution, report/baseline path resolution, and mutation JSON parsing in gate AISDLC007 to reject injection, traversal, and malformed score payloads fail-closed
  So that mutation testing cannot execute arbitrary commands, access files outside the workspace, or bypass the baseline ratchet

  @security @mitigation
  Scenario Outline: Crafted --mutate or --config arguments with shell metacharacters or flag injection are rejected fail-closed
    Given a workspace invoking "aisdlc verify mutation" with untrusted "<flag>" value "<payload>"
    When the CLI validates arguments before invoking Stryker with "shell: false"
    Then the command fails closed with "GATE-BLOCKED" and a non-zero exit code
    And no child shell process is spawned

    Examples:
      | flag     | payload                                |
      | --mutate | packages/core/src/**/*.ts; rm -rf /    |
      | --mutate | $(whoami)                              |
      | --mutate | --exec=malicious                       |
      | --mutate | ../../outside/**/*.ts                  |
      | --config | ../../outside/stryker.config.mjs       |

  @security @mitigation
  Scenario Outline: Path traversal or symlink escape via --report or --baseline is blocked before filesystem access
    Given a workspace with a confined repository root
    When "aisdlc verify mutation" is invoked with "<flag>" targeting "<unsafe_path>"
    Then "isSafeWithinRoot" and "realpathSync" confinement rejects the path fail-closed with "GATE-BLOCKED"
    And no file outside the repository root or inside ".git/" is read or modified

    Examples:
      | flag       | unsafe_path                    |
      | --report   | ../../etc/passwd               |
      | --report   | reports/symlink-outside.json   |
      | --baseline | ../../outside-baseline.json    |
      | --baseline | .git/hooks/pre-commit          |

  @security @mitigation
  Scenario Outline: Malformed mutation report JSON with prototype pollution keys or non-finite scores fails closed
    Given a Stryker mutation JSON report containing "<malformed_payload>"
    When "@aisdlc/core" evaluates gate "AISDLC007" with "ratchet_mode: true"
    Then gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code
    And "Object.prototype" remains unpolluted and "quality-baseline.json" is not overwritten

    Examples:
      | malformed_payload                                                              |
      | {"__proto__":{"polluted":true},"files":{}}                                     |
      | {"files":{"src/a.ts":{"mutants":[{"status":"Unknown"}]}}}                      |
      | {"files":{},"mutationScore":null}                                              |
      | non-finite NaN or Infinity score outside [0, 100]                              |
```
