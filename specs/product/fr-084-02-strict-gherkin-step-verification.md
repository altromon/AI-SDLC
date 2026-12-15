---
id: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
type: functional-requirement
title: Strict Gherkin Step Verification Blocking Undefined, Ambiguous, and Pending Steps (AISDLC005)
status: active
derived-from:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
verification:
  - scenario-ref: SB-084-COMPILE-AND-VERIFY-EVIDENCE
  - scenario-ref: SB-084-FAIL-2-UNDEFINED-STEP-AISDLC005
---


## Requirement

# FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION: Strict Gherkin Step Verification Blocking Undefined, Ambiguous, and Pending Steps (AISDLC005)

## 1. Normative Specification
1. **Strict Step Binding Audit (`AISDLC005`)**:
   - `aisdlc verify gherkin` MUST parse all steps in compiled and extracted `.feature` files (expanding `Scenario Outline` placeholders against `Examples` rows) and resolve each step against the corresponding step definition files across all 5 polyglot languages (`typescript`, `python`, `go`, `rust`, `csharp`).
   - Any step that matches `0` step definitions (`undefined`), matches `> 1` step definitions (`ambiguous`), or resolves to an empty/comment-only/no-op body (`() => {}`, `async () => {}`, Python `pass`/`...`, Go `{ return nil }` with no prior statements, Rust `{}`, C# `{}`) or language-aware pending/stub body (`throw new Error(...'RED: Step not implemented'...)`, `return 'pending'`, `callback(null, 'pending')`, `PendingStepException`, `godog.ErrPending`, `NotImplementedError`, `todo!()`, `unimplemented!()`, `NotImplementedException`, `// TODO` / `# TODO` comments — never matching bare domain literals like `'PENDING'`) MUST emit a blocking diagnostic with code `AISDLC005` including the feature file, step text, language, and classification (`undefined` | `ambiguous` | `pending`).
2. **Fail-Closed Gate Behavior**:
   - Presence of one or more `AISDLC005` diagnostics MUST cause `aisdlc verify gherkin` (and `aisdlc verify all`) to exit with non-zero status `1`.
   - Zero `AISDLC005` bypasses or warning-only downgrades are permitted for non-ratcheted features.

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION @automated @regression
Feature: Strict Gherkin Step Verification Blocking Undefined, Ambiguous, and Pending Steps (AISDLC005)
  As a framework maintainer
  I want aisdlc verify gherkin to block undefined, ambiguous, and pending steps with AISDLC005 across TS, Python, Go, Rust, and C#
  So that unimplemented or conflicting BDD step definitions can never pass CI

  @nominal
  Scenario: Fully implemented unambiguous step definitions pass verify gherkin with zero AISDLC005 errors
    Given every step in every compiled ".feature" file matches exactly one implemented step definition
    When "aisdlc verify gherkin" executes
    Then zero "AISDLC005" diagnostics are reported
    And the command exits with status "0"

  @boundary
  Scenario Outline: Polyglot step verifier detects undefined, ambiguous, and pending steps in all 5 supported languages
    Given a "<language>" step suite containing a "<defect_kind>" step binding
    When "aisdlc verify gherkin" evaluates the workspace
    Then diagnostic "AISDLC005" is emitted with classification "<defect_kind>"
    And the command exits with status "1"

    Examples:
      | language   | defect_kind |
      | typescript | undefined   |
      | python     | pending     |
      | go         | ambiguous   |
      | rust       | pending     |
      | csharp     | undefined   |

  @invalid
  Scenario: Pending auto-scaffolded step stub blocks verify gherkin
    Given a newly scaffolded step definition containing a pending or not-implemented marker
    When "aisdlc verify gherkin" runs
    Then diagnostic "AISDLC005" blocks the gate with exit status "1"
```

## Rationale

Checking only for non-empty step file existence allows empty stubs, duplicate regex patterns, and unimplemented steps to slip past Quality Gates. Enforcing `AISDLC005` across all 5 polyglot languages ensures every BDD step is genuinely bound and executable.
