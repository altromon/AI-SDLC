---
id: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
type: functional-requirement
title: Verification Evidence Emission in bdd-runner and Freshness Gate in verify testing (AISDLC006, PRODUCT080-081)
status: active
derived-from:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
  - LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
verification:
  - scenario-ref: SB-084-EMIT-VERIFICATION-EVIDENCE
  - scenario-ref: SB-084-COMPILE-AND-VERIFY-EVIDENCE
  - scenario-ref: SB-084-FAIL-3-STALE-OR-MISSING-EVIDENCE-AISDLC006
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
---


## Requirement

# FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE: Verification Evidence Emission in bdd-runner and Freshness Gate in verify testing (AISDLC006, PRODUCT080-081)

## 1. Normative Specification
1. **Evidence Emission (`bdd-runner.ts`)**:
   - Executing BDD suites via `bdd-runner.ts` MUST emit `reports/verification-evidence.json` strictly conforming to `schemas/product/verification-evidence.schema.json`:
     - `format`: `"pdac-verification-evidence/v1alpha1"`
     - `provider`: non-empty runner identifier (e.g., `"aisdlc-bdd-runner"`)
     - `run-id`: non-empty deterministic/traceable run identifier
     - `revision`: 40-hex or 64-hex Git commit SHA (`^([0-9a-f]{40}|[0-9a-f]{64})$`)
     - `results[]`: non-empty array of `{ "test-id", "level", "outcome", "citations": [{ "id", "digest" }] }` where `digest` is computed via RFC 0038 raw-LF SHA-256 (`contentDigestBytes`) over the cited product artifact file.
   - Evidence emission MUST use **deterministic single-writer atomic replacement** (clearing stale `reports/verification-evidence.json` at suite start or writing a temp file in `reports/` followed by atomic `fs.renameSync` under `--no-file-parallelism`) so concurrent workers cannot corrupt JSON or retain orphaned entries from deleted/skipped tests.
2. **Gate Validation (`verify testing` & PDaC validators)**:
   - `aisdlc verify testing` MUST inspect `reports/verification-evidence.json` and validate:
     - **Existence (`AISDLC006`)**: Missing `reports/verification-evidence.json` emits blocking diagnostic `AISDLC006` and exits `1`.
     - **Schema & Target Integrity (`PRODUCT080`–`PRODUCT081`)**: Malformed JSON or schema violations against `verification-evidence.schema.json` emit `PRODUCT080`; duplicate `results[].test-id` values or disallowed target artifact kinds in `results[].citations[].id` (outside `EVIDENCE_ALLOWED_TARGET_KINDS`: `functional-requirement`, `quality-requirement`, `constraint`, `structured-behaviour`, `domain-lifecycle`, `security-requirement`, `privacy-requirement`) emit `PRODUCT081`.
     - **Revision Binding, Completeness, Digest Freshness & Outcome (`AISDLC006`)**: `evidence.revision` MUST equal the current Git `HEAD` SHA when running inside a Git repository (`0000...` permitted only in non-Git test fixtures); every non-ratcheted active `SB-*` in the workspace MUST have at least one `passed` citation in `results[]` (preventing single-entry cherry-picking); and any `citations[].digest` that differs from the current raw-LF SHA-256 digest of the cited artifact (`stale`) or any non-`passed` outcome (`failed` / `inconclusive`) MUST emit blocking diagnostic `AISDLC006` and exit `1`.

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE @automated @regression
Feature: Verification Evidence Emission in bdd-runner and Freshness Gate in verify testing (AISDLC006, PRODUCT080-081)
  As a framework maintainer
  I want bdd-runner.ts to emit reports/verification-evidence.json (pdac-verification-evidence/v1alpha1) and verify testing to block missing, invalid, or stale evidence
  So that CI proves BDD tests ran against the exact current revision of every cited specification

  @nominal
  Scenario: bdd-runner emits valid verification-evidence.json and verify testing passes with zero diagnostics
    Given BDD scenarios execute via "bdd-runner.ts" against current product specifications
    When "reports/verification-evidence.json" is written and "aisdlc verify testing" runs
    Then the evidence file conforms to "pdac-verification-evidence/v1alpha1"
    And all citation digests match current raw-LF SHA-256 artifact digests with zero "AISDLC006" or "PRODUCT080"-"PRODUCT081" errors

  @boundary
  Scenario Outline: verify testing enforces AISDLC006 and PRODUCT080-081 across evidence boundary defects
    Given "reports/verification-evidence.json" has condition "<evidence_condition>"
    When "aisdlc verify testing" evaluates verification evidence
    Then blocking diagnostic "<expected_code>" is emitted with exit status "1"

    Examples:
      | evidence_condition                                        | expected_code |
      | evidence file missing from reports/                       | AISDLC006     |
      | cited artifact modified after evidence emission (stale)   | AISDLC006     |
      | invalid format string or missing required schema field    | PRODUCT080    |
      | disallowed target artifact kind in evidence citation      | PRODUCT081    |

  @invalid
  Scenario: Stale digest in verification-evidence.json blocks verify testing
    Given a cited "SB-*" or "FR-*" markdown file was edited after the last BDD run
    When "aisdlc verify testing" runs without re-executing BDD tests
    Then diagnostic "AISDLC006" reports a stale digest and exits with status "1"
```

## Rationale

Binding `verify testing` to a schema-validated `pdac-verification-evidence/v1alpha1` file with cryptographic raw-LF SHA-256 digests prevents stale or fabricated test reports from passing Quality Gates after specifications change.
