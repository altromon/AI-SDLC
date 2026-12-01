# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY.md
# ID Requerimiento: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY @automated @regression
Feature: Closed PDaC v1alpha2 JSON Schemas and Security-Privacy QR Structural Alignment
  As a framework maintainer
  I want Ajv2020 to compile closed v1alpha2 product schemas with common URN $refs and QR-aligned SEC-REQ/PRIV-REQ schemas
  So that every product, security, and privacy frontmatter obeys a closed deterministic schema contract

  @nominal
  Scenario: Ajv2020 resolves URN $refs across all 11 closed product artifact schemas and QR-aligned security/privacy schemas
    Given "schemas/product/common.schema.json" and the 11 v1alpha2 product artifact schemas are registered in "schemas.ts"
    And "schemas/security/security-req.schema.json" and "schemas/privacy/privacy-req.schema.json" require "quality-attribute", "applies-to", and "verification"
    When "verifyArtifactsSchemas" validates compliant "ACT", "JRN", "UC", "BR", "TERM", "BC", "FR", "QR", "CON", "SB", "LC", "SEC-REQ", and "PRIV-REQ" frontmatters
    Then all 13 artifact kinds pass Draft 2020-12 schema validation with 0 errors
    And isolated "SEC-REQ-*" and "PRIV-REQ-*" artifacts produce 0 PDaC model errors

  @boundary
  Scenario Outline: Closed v1alpha2 schema contracts enforce boundary constraints on clauses, scopes, and lifecycle states
    Given an artifact of kind "<artifact_kind>" authored with "<frontmatter_shape>"
    When the v1alpha2 schema registry validates the frontmatter
    Then the schema verdict is "<expected_verdict>"

    Examples:
      | artifact_kind          | frontmatter_shape                                                            | expected_verdict |
      | domain-lifecycle       | states entries containing only id, title, initial, and terminal booleans     | valid            |
      | constraint             | applies-to property omitted to denote product-wide scope                     | valid            |
      | structured-behaviour   | when clause starting with lowercase "when the command executes"              | invalid          |
      | security-requirement   | applies-to targeting "LC-083-ARTIFACT-GOVERNANCE" and scenario-ref "SB-083"  | valid            |

  @invalid
  Scenario: Disallowed additional frontmatter properties or legacy unmigrated keys are rejected by closed schemas
    Given a "functional-requirement" or "privacy-requirement" frontmatter containing legacy "verifiable-by" or undeclared extra keys
    When "verifyArtifactsSchemas" evaluates the document
    Then validation fails and reports the offending additional property
