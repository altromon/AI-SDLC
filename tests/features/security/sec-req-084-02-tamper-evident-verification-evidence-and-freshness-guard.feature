# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/security/requirements/sec-req-084-02-tamper-evident-verification-evidence-and-freshness-guard.md
# ID Requerimiento: SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
