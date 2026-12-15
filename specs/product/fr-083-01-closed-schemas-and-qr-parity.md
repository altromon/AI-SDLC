---
id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
type: functional-requirement
title: Closed PDaC v1alpha2 JSON Schemas and Security-Privacy QR Structural Alignment
status: active
derived-from:
  - UC-083-PDAC-V03-CORE
verification:
  - scenario-ref: SB-083-PDAC-VALIDATION
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
-->
## Requirement

# FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY: Closed PDaC v1alpha2 JSON Schemas and Security-Privacy QR Structural Alignment

## 1. Normative Specification
1. **Closed `schemas/product/` v1alpha2 Registry**:
   - `schemas/product/` MUST contain the exact upstream `juangcarmona/productshape` `schemas/v1alpha2/` closed JSON Schemas (`additionalProperties: false`, Draft 2020-12):
     - Shared definitions: `common.schema.json` (`$id: "urn:product-definition-as-code:schema:common:v1alpha2"`).
     - 11 Product Artifact schemas: `actor.schema.json`, `bounded-context.schema.json`, `business-rule.schema.json`, `constraint.schema.json`, `domain-lifecycle.schema.json` (kept 100% structurally/byte-compatible with upstream `v1alpha2` without adding custom frontmatter keys to `states[]`), `domain-term.schema.json` (replacing `term.schema.json`), `functional-requirement.schema.json` (replacing `requirement.schema.json`), `journey.schema.json`, `quality-requirement.schema.json` (replacing `requirement.schema.json`), `structured-behaviour.schema.json`, and `use-case.schema.json`.
     - Auxiliary PDaC v1alpha2 schemas: `verification-evidence.schema.json`, `citation-sidecar.schema.json`, `product-change.schema.json`, and `config.schema.json`.
   - Legacy `schemas/product/requirement.schema.json` and `schemas/product/term.schema.json` MUST be removed once `starter-schemas.ts` and `schemas.ts` are updated.
2. **Schema Loader & Starter Registry (`schemas.ts` & `starter-schemas.ts`)**:
   - `packages/core/src/verifiers/schemas.ts` (`TYPE_TO_SCHEMA_MAP`, `PREFIX_TAXONOMY`) MUST map `domain-term` (`TERM-`), `functional-requirement` (`FR-`), `quality-requirement` (`QR-`), `constraint` (`CON-`), `structured-behaviour` (`SB-`), and `domain-lifecycle` (`LC-`) to their respective `schemas/product/*.schema.json` files and pre-register `common.schema.json` in Ajv2020 (`allowUnionTypes: true`) so cross-schema `$ref` URNs resolve deterministically.
   - `packages/core/src/init/starter-schemas.ts` MUST be regenerated via `scripts/generate-starters.ts` to embed all updated schemas.
3. **`SEC-REQ-*` and `PRIV-REQ-*` Alignment to `QR-*` Contract**:
   - `schemas/security/security-req.schema.json` (`type: "security-requirement"`, `SEC-REQ-*`) and `schemas/privacy/privacy-req.schema.json` (`type: "privacy-requirement"`, `PRIV-REQ-*`) MUST enforce `additionalProperties: false` and require the `QR-*` structural fields:
     - `quality-attribute` (`string`, `minLength: 1`),
     - `applies-to` (non-empty array matching `^(JRN|UC|BC|LC)-[A-Z0-9]+(-[A-Z0-9]+)*$`),
     - `verification` (non-empty array conforming to `common.schema.json#/$defs/verificationItems`: `{ "scenario-ref": "SB-..." }` or transitional `{ "scenario": "...", "id"?: "..." }`),
     alongside their domain-specific governance properties (`security-domain` and `mitigates-abuse-case` for `SEC-REQ-*`; `privacy-principle`, `linddun-category`, and `governs-ropa` for `PRIV-REQ-*`; optional `protects-data-assets`, `enforced-in-enclave`, `compliance-references`, `uses-terms`, `provenance`, `citations`).
   - `SEC-REQ-*` and `PRIV-REQ-*` files MUST remain isolated in `security/` and `privacy/` (or `specs/security/`, `specs/privacy/`) outside `product/` so strict PDaC `product/` discovery never flags them with `PRODUCT003`, validating with 0 PDaC errors.
4. **Step 5 Self-Migration**:
   - During Step 5 of `CHG-083`, this requirement MUST be migrated to `product/requirements/functional/fr-083-01-closed-schemas-and-qr-parity.md` (`type: functional-requirement`, `derived-from: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` citing `SB-083-*`).

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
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
```

## Rationale

Enforces deterministic PDaC v0.3 core governance.


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
