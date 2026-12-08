---
id: SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
type: security-requirement
title: Tamper-Evident Verification Evidence Validation, Raw-LF Freshness Verification, and Symlink Rejection
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: cryptography
mitigates-abuse-case:
  - ABUSE-084-02-VERIFICATION-EVIDENCE-FORGERY-AND-STALE-REPLAY
compliance-references:
  - OWASP-ASVS-V6.2
  - OWASP-ASVS-V7.2
  - OWASP-ASVS-V10.3
  - CWE-345-Insufficient-Verification-of-Data-Authenticity
  - CWE-354-Improper-Validation-of-Integrity-Check-Value
  - CWE-294-Authentication-Bypass-by-Capture-replay
  - CWE-59-Improper-Link-Resolution
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-084-02-TAMPER-EVIDENCE-AND-FRESHNESS'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@evidence-integrity'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
verification:
  - scenario-ref: SB-084-EMIT-VERIFICATION-EVIDENCE
  - scenario-ref: SB-084-FAIL-3-STALE-OR-MISSING-EVIDENCE-AISDLC006
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
---

<!--
citations:
  - id: ABUSE-084-02-VERIFICATION-EVIDENCE-FORGERY-AND-STALE-REPLAY
    digest: sha256:e7ffd8cb00b08097bb1b3a8e4a7750c6a93a10609d10cd763bd9b1094a38d778
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:b737e1c65d08024de14a57276b92a8840ce5fba502b7cace1be85b5d1da1b5c1
  - id: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
    digest: sha256:01c078040b292341cc4b1aa308786f04e9eef5a3ef65eecbc69fdf3c62a1a431
  - id: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
    digest: sha256:5d9afc41e084dd177998205bffc24421728dfd5679b27015eb370ba7bb0ad13f
-->

# SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD: Tamper-Evident Verification Evidence Validation, Raw-LF Freshness Verification, and Symlink Rejection

## 1. Technical Control Statement
Emission (`bdd-runner.ts`) and verification (`aisdlc verify testing`, `PRODUCT080`–`PRODUCT081`, `AISDLC006`) of `reports/verification-evidence.json` MUST enforce cryptographic freshness, strict closed-schema integrity, and filesystem confinement:
1. **Closed-Schema & Anti-Pollution Parsing (`PRODUCT080`–`PRODUCT081`)**: `reports/verification-evidence.json` MUST be read under a bounded byte cap, parsed without prototype-polluting keys (`__proto__`, `constructor`, `prototype`), and validated strictly against `schemas/product/verification-evidence.schema.json` (`additionalProperties: false`). Duplicate `test-id` values, unknown properties, invalid `revision` SHAs, or disallowed citation target kinds MUST fail closed with `PRODUCT080` or `PRODUCT081` and exit code `1`.
2. **Live RFC 0038 Raw-LF SHA-256 Freshness & Passed-Only Gate (`AISDLC006`, `CWE-345`, `CWE-294`)**: `verify testing` MUST recompute `contentDigestBytes` (raw-LF SHA-256) against the live workspace file for every `results[].citations[]` entry. Any missing evidence file, forged/mismatched/stale digest, unresolvable artifact ID, or non-`passed` outcome (`failed` or `inconclusive`) MUST emit `AISDLC006` and exit with status `1`, never falling back to file modification timestamps.
3. **No-Symlink Workspace Confinement (`CWE-59`, `CWE-22`)**: Both `bdd-runner.ts` (when writing `reports/verification-evidence.json`) and `verify testing` (when reading it) MUST verify via `lstat` that neither `reports/` nor `reports/verification-evidence.json` is a symlink and that the resolved path stays strictly inside `repoRoot`.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-084-02-VERIFICATION-EVIDENCE-FORGERY-AND-STALE-REPLAY`, `UC-084-GHERKIN-SB-LC-COMPILER`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, `FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-084-02-TAMPER-EVIDENCE-AND-FRESHNESS @security @mitigation @automated @regression
Feature: Tamper-Evident Verification Evidence Validation, Raw-LF Freshness Verification, and Symlink Rejection
  As a security engineer governing AI-SDLC
  I want verification-evidence.json to be confined to repoRoot, validated against the closed v1alpha1 schema, and cryptographically matched against live raw-LF SHA-256 artifact digests
  So that forged, tampered, symlinked, or replayed stale evidence can never pass verify testing

  @security @mitigation @invalid
  Scenario: Forged digest, duplicate test-id, or extra schema property in verification-evidence.json fails closed
    Given "reports/verification-evidence.json" contains a forged citation digest, duplicate "test-id", or unpermitted property
    When "aisdlc verify testing" evaluates verification evidence
    Then blocking diagnostics "PRODUCT080", "PRODUCT081", or "AISDLC006" are emitted
    And the command exits with status "1"

  @security @mitigation @invalid
  Scenario: Replayed stale verification-evidence.json after upstream SB or FR edit fails closed with AISDLC006
    Given "reports/verification-evidence.json" was emitted prior to a single-byte edit in a cited "SB-*" or "FR-*" artifact
    When "aisdlc verify testing" runs without re-executing BDD tests
    Then diagnostic "AISDLC006" rejects the stale digest and exits with status "1"

  @security @mitigation @invalid
  Scenario: Symlinked reports/verification-evidence.json pointing outside repoRoot is rejected fail-closed
    Given "reports/verification-evidence.json" is a symlink targeting a file outside "repoRoot"
    When "bdd-runner.ts" or "aisdlc verify testing" accesses the evidence file
    Then access is rejected fail-closed with exit status "1" without reading or overwriting the external target
```
