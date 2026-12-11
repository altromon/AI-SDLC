---
id: SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
type: security-requirement
title: Tamper-Evident Verification Evidence Validation, Raw-LF Freshness Verification, and Symlink Rejection
status: active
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
  - '@SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD'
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
    digest: sha256:5e131d458b5ff8104c94f5799bf51b9cfa2918140558f8711669ddea45dc8926
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:1bef183a274d522ab3833b9a721480cda1eeeebf2560841c00df73997c477b21
  - id: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
    digest: sha256:6494fa68a3f0f3f96da53ff7f5ccf2eadc494c6bf51b40468eff2b2b35992fc7
  - id: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
    digest: sha256:3528a76f704c58f799c769e2f5112d5666140e07890267e9e01ec7612673564d
-->

# SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD: Tamper-Evident Verification Evidence Validation, Raw-LF Freshness Verification, and Symlink Rejection

## 1. Technical Control Statement
Emission (`bdd-runner.ts`) and verification (`aisdlc verify testing`, `PRODUCT080`–`PRODUCT081`, `AISDLC006`) of `reports/verification-evidence.json` MUST enforce cryptographic freshness, strict closed-schema integrity, and filesystem confinement:
1. **Closed-Schema & Anti-Pollution Parsing (`PRODUCT080`–`PRODUCT081`)**: `reports/verification-evidence.json` MUST be read under a bounded byte cap ($\le 5$ MiB), parsed without prototype-polluting keys (`__proto__`, `constructor`, `prototype`), and validated strictly against `schemas/product/verification-evidence.schema.json` (`additionalProperties: false`). Duplicate `results[].test-id` values, unknown properties, invalid `revision` SHAs, or disallowed citation target kinds in `results[].citations[].id` (outside `EVIDENCE_ALLOWED_TARGET_KINDS`) MUST fail closed with `PRODUCT080` or `PRODUCT081` and exit code `1`.
2. **Revision Binding, Completeness, Live RFC 0038 Raw-LF SHA-256 Freshness & Passed-Only Gate (`AISDLC006`, `CWE-345`, `CWE-294`)**: `verify testing` MUST verify that `evidence.revision === currentHeadSha` when running inside a Git repository (`0000...` permitted only in non-Git test fixtures), that every non-ratcheted active `SB-*` in the workspace has at least one `passed` citation in `results[]` (blocking single-entry cherry-picking), and MUST recompute `contentDigestBytes` (raw-LF SHA-256) against the live workspace file for every `results[].citations[]` entry. Any missing evidence file, revision mismatch, missing active `SB-*` coverage, forged/mismatched/stale digest, unresolvable artifact ID, or non-`passed` outcome (`failed` or `inconclusive`) MUST emit `AISDLC006` and exit with status `1`, never falling back to file modification timestamps.
3. **No-Symlink Workspace Confinement (`CWE-59`, `CWE-22`)**: Both `bdd-runner.ts` (when writing `reports/verification-evidence.json`) and `verify testing` (when reading it) MUST verify via `lstat` that neither `reports/` nor `reports/verification-evidence.json` is a symlink and that the resolved path stays strictly inside `repoRoot`.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-084-02-VERIFICATION-EVIDENCE-FORGERY-AND-STALE-REPLAY`, `UC-084-GHERKIN-SB-LC-COMPILER`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, `FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD @security @mitigation @automated @regression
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
