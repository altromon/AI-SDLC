---
id: SPEC-CHG-070-BDD-STEP-LANGUAGE-SYNC
type: delivery-spec
change-id: CHG-070-BDD-STEP-LANGUAGE-SYNC
profile: minor
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-070-BDD-STEP-LANGUAGE-SYNC"
  - "@automated"
citations:
  - id: UC-070-BDD-STEP-LANGUAGE-SYNC
    digest: sha256:972c10b6a329a121ca148c39a125a79fbbe2fbdad213a07809c8308462d08e9a
  - id: FR-070-BDD-STEP-LANGUAGE-SYNC-001
    digest: sha256:b589a0ec19eeb80f9eab219c0728c2bb09f91d648c33ae702c71c54860e08485
pdac-scope: cited
---

# Delivery Specification: CHG-070-BDD-STEP-LANGUAGE-SYNC

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-070-BDD-STEP-LANGUAGE-SYNC @functional @automated
Feature: Declarative vs Executable BDD Separation and Per-Feature Step Language Parity
  As a QA engineer and AI-SDLC maintainer
  I want Checkpoint 1 to validate only declarative Markdown-to-feature parity with --features-only and full verification to infer and enforce step definition language parity per feature
  So that step files are not required before implementation and always match each feature's production language

  @nominal
  Scenario: Declarative --features-only check passes at Checkpoint 1 and matching step files pass full verification
    Given a Markdown requirement extracted to a ".feature" file with "# ID Requerimiento:" and "# Origen:" headers
    And no step definition files exist yet in "tests/steps/" during Checkpoint 1
    When "aisdlc verify gherkin --features-only" executes
    Then only "MISSING", "OUT_OF_SYNC", and "ORPHAN_FEATURE" are checked and verification passes
    And when production source files citing the requirement or design contracts exist alongside matching "tests/steps/" files, full "aisdlc verify gherkin" passes

  @boundary
  Scenario Outline: Per-feature language inference and optional --lang scaffolding across all 5 supported languages
    Given a ".feature" file linked via citation or design contracts to production source files with extension "<extension>"
    When "resolveFeatureTargetLanguages" runs and "aisdlc gherkin scaffold" is invoked without "--lang"
    Then the inferred target languages include "<lang>"
    And step definitions are scaffolded for "<lang>" in "tests/steps/"

    Examples:
      | extension | lang |
      | .cs       | cs   |
      | .py       | py   |
      | .go       | go   |
      | .rs       | rs   |
      | .ts       | ts   |

  @invalid
  Scenario: Mismatched step definition language triggers STEP_LANGUAGE_MISMATCH
    Given a ".feature" file whose associated production source files resolve to language "cs"
    And "tests/steps/" contains ".steps.ts" step definitions for that feature instead of C# step definitions
    When full "checkGherkinInSync" runs with featuresOnly false
    Then verification fails and reports "STEP_LANGUAGE_MISMATCH"
```

---

## 2. Cybersecurity and Mitigation Scenarios (Abuse Scenarios)

```gherkin
@CHG-070-BDD-STEP-LANGUAGE-SYNC @security @mitigation
Feature: Security Mitigation for CHG-070-BDD-STEP-LANGUAGE-SYNC
  Scenario: Symlinks and excluded directories are skipped during production source scanning
    Given a repository containing symlinks or excluded directories such as "node_modules/" or ".git/"
    When "resolveFeatureTargetLanguages" scans for production source files
    Then symlinks and excluded directories are never traversed or resolved outside the repository root
```
