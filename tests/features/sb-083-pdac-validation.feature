# language: en
# Source: specs/product/sb-083-pdac-validation.md
@SB-083-PDAC-VALIDATION @automated @regression @UC-083-PDAC-V03-CORE
Feature: PDaC v0.3 Validation Accepts Closed v1alpha2 Artifact
  Scenario: PDaC v0.3 Validation Accepts Closed v1alpha2 Artifact
    Given a product artifact with closed v1alpha2 frontmatter and homogeneous bilingual sections
    When the PDaC v0.3 validation engine evaluates the artifact
    Then the artifact transitions to ACTIVE with zero diagnostic errors
